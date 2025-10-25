from flask import Flask, jsonify
from flask_cors import CORS
import serial
import time

app = Flask(__name__)
CORS(app)

# --------- Arduino Connection Function ---------
def connect_arduino(port='COM5', baud=9600, retries=5, delay=2):
    for attempt in range(retries):
        try:
            arduino = serial.Serial(port, baud, timeout=2)
            time.sleep(3)
            arduino.reset_input_buffer()
            print(f"✅ Arduino connected successfully on {port}")
            
            # Wait for Arduino ready message
            timeout = time.time() + 10
            while time.time() < timeout:
                if arduino.in_waiting > 0:
                    line = arduino.readline().decode('utf-8').strip()
                    print(f"Arduino: {line}")
                    if "HEALTH_MONITOR_ARDUINO_READY" in line:
                        print("✅ Arduino is ready!")
                        return arduino
            print("⚠️ Arduino did not send ready message, retrying...")
        except Exception as e:
            print(f"❌ Arduino connection failed (Attempt {attempt+1}/{retries}): {e}")
        time.sleep(delay)
    return None

# --------- Connect to Arduino ---------
arduino = connect_arduino()

@app.route('/data')
def get_data():
    try:
        if arduino is None:
            return jsonify({
                "error": "Arduino not connected",
                "message": "Please ensure Arduino is on COM5 and no other program is using it"
            })
        
        arduino.reset_input_buffer()
        timeout = time.time() + 5
        
        while time.time() < timeout:
            if arduino.in_waiting > 0:
                line = arduino.readline().decode('utf-8').strip()
                print(f"📡 Raw Arduino data: '{line}'")
                
                if line and ',' in line:
                    values = line.split(',')
                    if len(values) == 6:
                        try:
                            # Arduino अब direct BPM भेज रहा है
                            data = {
                                "temperature": float(values[0]),
                                "heartRate": int(values[1]),
                                "oxygen": int(values[2]),
                                "humidity": float(values[3]),
                                "fall": bool(int(values[4])),
                                "ecg": int(values[5])  # Direct BPM from Arduino
                            }
                            print(f"✅ Forwarding REAL Arduino data: {data}")
                            return jsonify(data)
                        except ValueError as ve:
                            print(f"❌ Data conversion error: {ve}")
                            continue
        
        return jsonify({"error": "No valid data from Arduino"})
        
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return jsonify({"error": str(e)})

@app.route('/status')
def get_status():
    if arduino is None:
        return jsonify({"status": "disconnected", "message": "Arduino not connected"})
    else:
        return jsonify({"status": "connected", "message": "Arduino is ready"})

if __name__ == '__main__':
    print("🌐 Server starting - REAL ARDUINO DATA ONLY")
    print("📡 Waiting for Arduino data on COM5...")
    app.run(debug=False, host='0.0.0.0', port=5000)

from flask import Flask, jsonify
from flask_cors import CORS
import serial
import time

app = Flask(__name__)
CORS(app)

# Arduino setup - sirf COM5 try karen
try:
    arduino = serial.Serial('COM5', 9600, timeout=2)
    time.sleep(3)  # Arduino boot hone ka wait karen
    print("✅ Arduino connected successfully on COM5")
    
    # Clear any existing data in buffer
    arduino.reset_input_buffer()
    
    # Wait for Arduino ready message
    timeout = time.time() + 10  # 10 seconds timeout
    while time.time() < timeout:
        if arduino.in_waiting > 0:
            line = arduino.readline().decode('utf-8').strip()
            print(f"Arduino message: {line}")
            if "READY" in line:
                print("✅ Arduino is ready!")
                break
    else:
        print("⚠️  Arduino ready message timeout")
        
except Exception as e:
    print(f"❌ Arduino connection failed: {e}")
    arduino = None
    print("⚠️  Running in demo mode")

@app.route('/data')
def get_data():
    try:
        if arduino is None:
            # Demo data
            import random
            return jsonify({
                "temperature": round(36.5 + random.random(), 1),
                "heartRate": random.randint(70, 90),
                "oxygen": random.randint(95, 99),
                "humidity": random.randint(45, 65),
                "fall": False
            })
        
        # Arduino se data read karen
        arduino.reset_input_buffer()  # Clear old data
        
        # Wait for data with timeout
        timeout = time.time() + 5  # 5 seconds timeout
        while time.time() < timeout:
            if arduino.in_waiting > 0:
                line = arduino.readline().decode('utf-8').strip()
                print(f"📡 Raw data from Arduino: '{line}'")
                
                if line and ',' in line:
                    values = line.split(',')
                    if len(values) == 5:
                        temp, heart, oxygen, humidity, fall = values
                        data = {
                            "temperature": float(temp),
                            "heartRate": int(heart),
                            "oxygen": int(oxygen),
                            "humidity": int(humidity),
                            "fall": bool(int(fall))
                        }
                        print(f"✅ Parsed data: {data}")
                        return jsonify(data)
        
        return jsonify({"error": "Timeout waiting for Arduino data"})
        
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return jsonify({"error": str(e)})

@app.route('/test')
def test_connection():
    status = "Connected to Arduino" if arduino else "Demo Mode"
    return jsonify({"message": "Server is running!", "status": status})

@app.route('/')
def home():
    return """
    <h1>Health Monitoring Server</h1>
    <p>✅ Server is running!</p>
    <p><a href="/test">Test Connection</a></p>
    <p><a href="/data">Get Sensor Data</a></p>
    """

if __name__ == '__main__':
    
    print("📊 Access the dashboard by opening index.html in browser")
    app.run(debug=True, host='0.0.0.0', port=5000)
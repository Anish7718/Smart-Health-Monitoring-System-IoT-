// ---------------- WELCOME SCREEN ----------------
function closeWelcomeScreen() {
    document.getElementById('welcomeScreen').style.display = 'none';
    document.getElementById('mainDashboard').style.display = 'flex';
    console.log("🚀 Welcome screen closed, dashboard started");
}

// ---------------- GLOBAL VARIABLES ----------------
let currentPatientData = {
    temperature: null,
    heartRate: null,
    oxygen: null,
    humidity: null,
    fall: null,
    ecg: null
};

let isDataFetched = false;
let connectionStatus = "disconnected";

// ---------------- MEDICAL ALERT SYSTEM (Only Critical Alerts) ----------------
const customAlert = document.getElementById('customAlert');
const alertMessage = document.getElementById('alertMessage');
const alertOkBtn = document.getElementById('alertOkBtn');

function showMedicalAlert(message) {
    // Only show critical medical alerts
    const criticalKeywords = ['FALL DETECTED', 'CRITICAL', 'ATTENTION', 'EMERGENCY', 'DANGER'];
    const isCritical = criticalKeywords.some(keyword => 
        message.toUpperCase().includes(keyword)
    );
    
    if (isCritical && customAlert && alertMessage) {
        alertMessage.textContent = message;
        customAlert.style.display = 'flex';
        console.log("🚨 MEDICAL ALERT TRIGGERED:", message);
        
        // Auto-hide after 10 seconds for safety
        setTimeout(() => {
            if (customAlert.style.display === 'flex') {
                customAlert.style.display = 'none';
            }
        }, 10000);
    } else {
        // Non-critical messages just log to console
        console.log("ℹ️ Info:", message);
    }
}

if (alertOkBtn) {
    alertOkBtn.addEventListener('click', () => {
        customAlert.style.display = 'none';
    });
}

if (customAlert) {
    customAlert.addEventListener('click', function(e) {
        if (e.target === this) {
            customAlert.style.display = 'none';
        }
    });
}

// ---------------- CONNECTION CHECK ----------------
async function checkArduinoConnection() {
    try {
        let response = await fetch("http://localhost:5000/status");
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        let data = await response.json();
        connectionStatus = data.status;
        
        console.log(`🔌 Connection Status: ${connectionStatus}`);
        return connectionStatus === "connected";
    } catch (error) {
        console.error("❌ Cannot reach server:", error);
        connectionStatus = "error";
        return false;
    }
}

// ---------------- REAL DATA FETCH FROM ARDUINO ----------------
async function fetchDataFromArduino() {
    try {
        console.log("🔄 Fetching REAL data from Arduino...");
        
        let response = await fetch("http://localhost:5000/data");
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        let data = await response.json();
        console.log("📊 REAL Arduino data received:", data);
        
        if (data.error) {
            console.error("❌ Arduino Error:", data.error);
            return null;
        }
        
        // Validate all required fields
        const requiredFields = ['temperature', 'heartRate', 'oxygen', 'humidity', 'fall', 'ecg'];
        const missingFields = requiredFields.filter(field => !(field in data));
        
        if (missingFields.length > 0) {
            console.error("❌ Missing fields in Arduino data:", missingFields);
            return null;
        }
        
        console.log("✅ All REAL data fields validated");
        return data;
        
    } catch (error) {
        console.error("❌ Error fetching REAL Arduino data:", error);
        return null;
    }
}

// Helper to update sensor status
function updateSensorStatus(elementId, text, className) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = text;
        element.className = `status ${className}`;
    }
}

function updateAllSensorsStatus(text, className) {
    ["tempStatus", "heartStatus", "oxygenStatus", "humidityStatus", "fallStatus", "ecgStatus"].forEach(id => {
        updateSensorStatus(id, text, className);
    });
}

// ---------------- INDIVIDUAL FETCH FUNCTIONS ----------------
async function fetchTemperature() { 
    console.log("🌡️ Fetching REAL temperature from Arduino...");
    await fetchSensor("temperature", "temp", "tempStatus"); 
}

async function fetchHeartRate() { 
    console.log("❤️ Fetching REAL heart rate from Arduino...");
    await fetchSensor("heartRate", "heart", "heartStatus"); 
}

async function fetchOxygen() { 
    console.log("🫁 Fetching REAL oxygen from Arduino...");
    await fetchSensor("oxygen", "oxygen", "oxygenStatus"); 
}

async function fetchHumidity() { 
    console.log("💧 Fetching REAL humidity from Arduino...");
    await fetchSensor("humidity", "humidity", "humidityStatus"); 
}

async function fetchFallDetection() { 
    console.log("🧍‍♂️ Fetching REAL fall detection from Arduino...");
    await fetchSensor("fall", "fall", "fallStatus"); 
}

async function fetchECG() { 
    console.log("📈 Fetching REAL ECG from Arduino...");
    await fetchSensor("ecg", "ecg", "ecgStatus"); 
}

// ---------------- IMPROVED INDIVIDUAL SENSOR FETCH ----------------
async function fetchSensor(sensorKey, displayId, statusId) {
    console.log(`📡 Starting to fetch REAL ${sensorKey} from Arduino...`);
    
    updateSensorStatus(statusId, "⏳ Reading Sensor...", "waiting");

    const data = await fetchDataFromArduino();
    
    if (!data) {
        console.error(`❌ No REAL data received for ${sensorKey}`);
        updateSensorStatus(statusId, "❌ No Data", "critical");
        return;
    }

    console.log(`✅ Data for ${sensorKey}:`, data[sensorKey]);

    if (data[sensorKey] === undefined || data[sensorKey] === null) {
        console.error(`❌ ${sensorKey} data missing in Arduino response`);
        updateSensorStatus(statusId, "❌ No Data", "critical");
        return;
    }

    // Update values with REAL Arduino data
    try {
        let value;
        let displayElement = document.getElementById(displayId);
        
        if (!displayElement) {
            console.error(`❌ Display element not found: ${displayId}`);
            updateSensorStatus(statusId, "❌ Display Error", "critical");
            return;
        }

        switch (sensorKey) {
            case "temperature":
                value = parseFloat(data.temperature);
                if (isNaN(value)) throw new Error("Invalid temperature value");
                currentPatientData.temperature = value;
                displayElement.textContent = value.toFixed(1) + " °C";
                break;
                
            case "heartRate":
                value = parseInt(data.heartRate);
                if (isNaN(value)) throw new Error("Invalid heart rate value");
                currentPatientData.heartRate = value;
                displayElement.textContent = value + " BPM";
                break;
                
            case "oxygen":
                value = parseInt(data.oxygen);
                if (isNaN(value)) throw new Error("Invalid oxygen value");
                currentPatientData.oxygen = value;
                displayElement.textContent = value + " %";
                break;
                
            case "humidity":
                value = parseFloat(data.humidity);
                if (isNaN(value)) throw new Error("Invalid humidity value");
                currentPatientData.humidity = value;
                displayElement.textContent = value.toFixed(1) + " %";
                break;
                
            case "fall":
                value = Boolean(data.fall);
                currentPatientData.fall = value;
                displayElement.textContent = value ? "🚨 Fall Detected!" : "✅ Safe";
                if (value) {
                    showMedicalAlert("🚨 FALL DETECTED!\n\nPatient may have fallen. Immediate assistance required!");
                }
                break;
                
            case "ecg":
                value = parseInt(data.ecg);
                if (isNaN(value)) throw new Error("Invalid ECG value");
                currentPatientData.ecg = value;
                displayElement.textContent = value + " BPM";
                break;
        }

        console.log(`✅ ${sensorKey} updated successfully:`, value);

        // Update individual status for this sensor
        updateIndividualStatusForSensor(sensorKey, value, statusId);
        updateSensorStatus(statusId, "✅ Real Data", "normal");
        
        // MARK DATA AS FETCHED - THIS IS THE KEY FIX
        isDataFetched = true;
        console.log(`✅ ${sensorKey} data marked as fetched`);
        
    } catch (error) {
        console.error(`❌ Error updating ${sensorKey}:`, error);
        updateSensorStatus(statusId, "❌ Data Error", "critical");
    }
}

// ---------------- INDIVIDUAL STATUS UPDATE ----------------
function updateIndividualStatusForSensor(sensorKey, value, statusId) {
    const rules = {
        temperature: (v) => v >= 36.0 && v <= 37.5,
        heartRate: (v) => v >= 60 && v <= 100,
        oxygen: (v) => v >= 95,
        humidity: (v) => v >= 30 && v <= 60,
        fall: (v) => !v,
        ecg: (v) => v >= 60 && v <= 100
    };

    const setStatus = (condition, fall = false) => {
        let el = document.getElementById(statusId);
        if (el) {
            if (condition) {
                el.textContent = "✅ Normal";
                el.className = "status normal";
            } else {
                el.textContent = fall ? "🚨 Alert!" : "⚠️ Critical";
                el.className = "status critical";
                
                // Show medical alert for critical values (except humidity)
                if (sensorKey !== 'humidity' && !condition) {
                    let alertMsg = "";
                    switch(sensorKey) {
                        case 'temperature':
                            alertMsg = `CRITICAL: Body Temperature ${value}°C is outside normal range (36.0-37.5°C)`;
                            break;
                        case 'heartRate':
                            alertMsg = `CRITICAL: Heart Rate ${value}BPM is outside normal range (60-100 BPM)`;
                            break;
                        case 'oxygen':
                            alertMsg = `CRITICAL: Oxygen Level ${value}% is below normal (should be ≥95%)`;
                            break;
                        case 'ecg':
                            alertMsg = `CRITICAL: ECG Heart Rate ${value}BPM is outside normal range (60-100 BPM)`;
                            break;
                    }
                    if (alertMsg) {
                        showMedicalAlert(alertMsg);
                    }
                }
            }
        }
    };

    if (sensorKey === "fall") {
        setStatus(rules.fall(value), true);
    } else if (rules[sensorKey]) {
        setStatus(rules[sensorKey](value));
    }
}

// ---------------- FETCH ALL SENSORS ----------------
async function fetchAllSensors() {
    console.log("📡 Fetching ALL REAL sensors from Arduino...");
    updateAllSensorsStatus("⏳ Reading Sensors...", "waiting");

    const data = await fetchDataFromArduino();
    if (!data) {
        updateAllSensorsStatus("❌ Failed", "critical");
        return;
    }

    console.log("✅ ALL REAL sensors data received:", data);

    try {
        currentPatientData = {
            temperature: parseFloat(data.temperature),
            heartRate: parseInt(data.heartRate),
            oxygen: parseInt(data.oxygen),
            humidity: parseFloat(data.humidity),
            fall: Boolean(data.fall),
            ecg: parseInt(data.ecg)
        };

        // Validate all values
        Object.entries(currentPatientData).forEach(([key, value]) => {
            if (typeof value === 'number' && isNaN(value)) {
                throw new Error(`Invalid ${key} value: ${data[key]}`);
            }
        });

        updateDashboard(currentPatientData);
        updateAllSensorsStatus("✅ Real Data", "normal");
        isDataFetched = true;
        
        console.log("✅ ALL REAL sensors updated successfully:", currentPatientData);
        
    } catch (error) {
        console.error("❌ Error processing REAL sensor data:", error);
        updateAllSensorsStatus("❌ Data Error", "critical");
    }
}

// ---------------- DASHBOARD UPDATE ----------------
function updateDashboard(data) {
    if (!data) {
        console.error("❌ No data provided to updateDashboard");
        return;
    }
    
    console.log("🔄 Updating dashboard with REAL data:", data);
    
    try {
        // Update all values with REAL data
        if (data.temperature) {
            document.getElementById("temp").textContent = data.temperature.toFixed(1) + " °C";
        }
        if (data.heartRate) {
            document.getElementById("heart").textContent = data.heartRate + " BPM";
        }
        if (data.oxygen) {
            document.getElementById("oxygen").textContent = data.oxygen + " %";
        }
        if (data.humidity) {
            document.getElementById("humidity").textContent = data.humidity.toFixed(1) + " %";
        }
        document.getElementById("fall").textContent = data.fall ? "🚨 Fall Detected!" : "✅ Safe";
        if (data.ecg) {
            document.getElementById("ecg").textContent = data.ecg + " BPM";
        }
        
        updateIndividualStatus(data);
        console.log("✅ Dashboard updated with REAL data successfully");
        
    } catch (error) {
        console.error("❌ Error updating dashboard with REAL data:", error);
    }
}

// ---------------- STATUS CHECK ----------------
function updateIndividualStatus(data, specificSensor = null) {
    const rules = {
        temperature: (v) => v >= 36.0 && v <= 37.5,
        heartRate: (v) => v >= 60 && v <= 100,
        oxygen: (v) => v >= 95,
        humidity: (v) => v >= 30 && v <= 60,
        fall: (v) => !v,
        ecg: (v) => v >= 60 && v <= 100
    };

    const sensors = {
        temperature: () => setStatus("tempStatus", rules.temperature(data.temperature)),
        heartRate: () => setStatus("heartStatus", rules.heartRate(data.heartRate)),
        oxygen: () => setStatus("oxygenStatus", rules.oxygen(data.oxygen)),
        humidity: () => setStatus("humidityStatus", rules.humidity(data.humidity)),
        fall: () => setStatus("fallStatus", rules.fall(data.fall), true),
        ecg: () => setStatus("ecgStatus", rules.ecg(data.ecg))
    };

    function setStatus(id, condition, fall = false) {
        let el = document.getElementById(id);
        if (el) {
            if (condition) {
                el.textContent = "✅ Normal";
                el.className = "status normal";
            } else {
                el.textContent = fall ? "🚨 Alert!" : "⚠️ Critical";
                el.className = "status critical";
            }
        }
    }

    if (specificSensor) {
        sensors[specificSensor]();
    } else {
        Object.values(sensors).forEach(fn => fn());
    }
}

// ---------------- OVERALL CHECK ----------------
function updateStatus() {
    if (!isDataFetched) {
        console.log("ℹ️ No data fetched yet");
        showMedicalAlert("⚠️ Please fetch patient data first before checking status!");
        return;
    }
    checkPatientStatus(currentPatientData);
}

function checkPatientStatus(data) {
    // Check if we have at least some data to analyze
    const hasData = Object.values(data).some(value => value !== null && value !== undefined);
    
    if (!hasData) {
        console.log("ℹ️ No patient data available for analysis");
        showMedicalAlert("⚠️ No patient data available. Please fetch data first.");
        return;
    }
    
    let isNormal = true;
    let criticalParams = [];

    // Check each parameter individually
    if (data.temperature !== null && data.temperature !== undefined) {
        if (data.temperature < 36.0 || data.temperature > 37.5) {
            isNormal = false;
            criticalParams.push(`Temperature: ${data.temperature}°C`);
        }
    }

    if (data.heartRate !== null && data.heartRate !== undefined) {
        if (data.heartRate < 60 || data.heartRate > 100) {
            isNormal = false;
            criticalParams.push(`Heart Rate: ${data.heartRate}BPM`);
        }
    }

    if (data.oxygen !== null && data.oxygen !== undefined) {
        if (data.oxygen < 95) {
            isNormal = false;
            criticalParams.push(`Oxygen: ${data.oxygen}%`);
        }
    }

    if (data.humidity !== null && data.humidity !== undefined) {
        if (data.humidity < 30 || data.humidity > 60) {
            isNormal = false;
            criticalParams.push(`Humidity: ${data.humidity}%`);
        }
    }

    if (data.fall !== null && data.fall !== undefined) {
        if (data.fall) {
            isNormal = false;
            criticalParams.push("Fall Detected");
        }
    }

    if (data.ecg !== null && data.ecg !== undefined) {
        if (data.ecg < 60 || data.ecg > 100) {
            isNormal = false;
            criticalParams.push(`ECG: ${data.ecg}BPM`);
        }
    }

    let box = document.getElementById("resultBox");
    if (!box) {
        console.error("❌ Result box element not found");
        return;
    }
    
    box.style.display = "flex";

    if (isNormal) {
        box.className = "animated-result happy";
        box.innerHTML = `<div class="emoji">😊</div>
                         <p>✅ Patient is Normal</p>
                         <span class="hint">All health parameters are stable</span>`;
    } else {
        box.className = "animated-result danger";
        box.innerHTML = `<div class="emoji">⚠️</div>
                         <p>🚨 Patient needs Attention!</p>
                         <span class="hint">One or more parameters are critical</span>`;
        
    }
}

// ---------------- RESET DATA ----------------
function resetData() {
    console.log("🔄 Resetting all REAL data...");
    
    currentPatientData = {
        temperature: null,
        heartRate: null,
        oxygen: null,
        humidity: null,
        fall: null,
        ecg: null
    };
    
    // Reset dashboard values
    document.getElementById("temp").textContent = "-- °C";
    document.getElementById("heart").textContent = "-- BPM";
    document.getElementById("oxygen").textContent = "-- %";
    document.getElementById("humidity").textContent = "-- %";
    document.getElementById("fall").textContent = "--";
    document.getElementById("ecg").textContent = "-- BPM";
    
    // Reset status indicators
    updateAllSensorsStatus("Click to Fetch", "waiting");
    
    // Reset form
    document.getElementById("patientName").value = "";
    document.getElementById("patientAge").value = "";
    document.getElementById("patientGender").value = "";
    document.getElementById("patientmobile").value = "";
    
    // Hide result box
    const resultBox = document.getElementById("resultBox");
    if (resultBox) {
        resultBox.style.display = "none";
    }
    
    isDataFetched = false;
    
    console.log("✅ REAL data reset completed");
}

// ---------------- PRINT REPORT ----------------
function printReport() {
    if (!isDataFetched) {
        console.log("ℹ️ No data to print");
        showMedicalAlert("⚠️ Please fetch patient data first before printing report!");
        return;
    }
    
    let name = document.getElementById("patientName").value || "N/A";
    let age = document.getElementById("patientAge").value || "N/A";
    let gender = document.getElementById("patientGender").value || "N/A";
    let mobile = document.getElementById("patientmobile").value || "N/A";

    let temp = document.getElementById("temp").innerText;
    let heart = document.getElementById("heart").innerText;
    let oxygen = document.getElementById("oxygen").innerText;
    let humidity = document.getElementById("humidity").innerText;
    let fall = document.getElementById("fall").innerText;
    let ecg = document.getElementById("ecg").innerText;

    let resultText = document.getElementById("resultBox").innerText || "N/A";

    let reportWindow = window.open("", "PrintWindow", "width=600,height=700");
    reportWindow.document.write(`
        <html>
        <head>
            <title>Patient Report</title>
            <style>
                body { font-family: Arial; padding: 20px; }
                h1 { text-align: center; color: #0056b3; }
                .info-box { border: 1px solid #0056b3; padding: 15px; border-radius: 6px; margin-bottom: 20px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 25px; }
                th, td { border: 1px solid #aaa; padding: 10px; text-align: left; }
                th { background: #0056b3; color: white; }
                .result-box { border: 2px solid #0056b3; padding: 15px; border-radius: 6px; text-align: center; margin-bottom: 20px; }
                .btn { padding:10px 20px; background:#0056b3; color:white; border:none; border-radius:5px; cursor:pointer; }
            </style>
        </head>
        <body>
            <h1>🧾 Patient Health Report</h1>
            <div class="info-box">
                <p><strong>Name:</strong> ${name}</p>
                <p><strong>Age:</strong> ${age}</p>
                <p><strong>Gender:</strong> ${gender}</p>
                <p><strong>Mobile:</strong> ${mobile}</p>
            </div>
            <table>
                <tr><th>Parameter</th><th>Value</th></tr>
                <tr><td>🌡️ Temperature</td><td>${temp}</td></tr>
                <tr><td>❤️ Heart Rate</td><td>${heart}</td></tr>
                <tr><td>🫁 Oxygen</td><td>${oxygen}</td></tr>
                <tr><td>💧 Humidity</td><td>${humidity}</td></tr>
                <tr><td>🧍‍♂️ Fall Detection</td><td>${fall}</td></tr>
                <tr><td>📈 ECG Heart Rate</td><td>${ecg}</td></tr>
            </table>
            <div class="result-box">${resultText}</div>
            <button class="btn" onclick="window.print()">⬇️ Print PDF</button>
        </body>
        </html>
    `);
    reportWindow.document.close();
}

// ---------------- INITIALIZATION ----------------
console.log("🚀 Health Monitoring Dashboard Initialized - REAL DATA MODE");

// Auto-show welcome screen on load
document.addEventListener('DOMContentLoaded', function() {
    console.log("📄 DOM fully loaded - Welcome screen active");
    // Welcome screen is visible by default from HTML
});
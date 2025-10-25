// Global variables to store current patient data
let currentPatientData = {
    temperature: null,
    heartRate: null,
    oxygen: null,
    humidity: null,
    fall: null
};

let isDataFetched = false;

// Custom Alert System Elements
const customAlert = document.getElementById('customAlert');
const alertMessage = document.getElementById('alertMessage');
const alertOkBtn = document.getElementById('alertOkBtn');

// Function to show alert 
function showAlert(message) {
    if (customAlert && alertMessage) {
        alertMessage.textContent = message;
        customAlert.style.display = 'flex';
    }
}

// OK button hides the alert 
if (alertOkBtn) {
    alertOkBtn.addEventListener('click', () => {
        if (customAlert) {
            customAlert.style.display = 'none';
        }
    });
}

// Close alert when clicking outside
if (customAlert) {
    customAlert.addEventListener('click', function(e) {
        if (e.target === this) {
            customAlert.style.display = 'none';
        }
    });
}

// Individual Sensor Fetch Functions (NO ALERTS HERE)
async function fetchTemperature() {
    console.log("🌡️ Fetching temperature...");
    updateSensorStatus("tempStatus", "⏳ Fetching...", "waiting");
    
    const data = await fetchDataFromArduino();
    if (data && data.temperature !== undefined) {
        currentPatientData.temperature = parseFloat(data.temperature);
        document.getElementById("temp").textContent = data.temperature.toFixed(1) + " °C";
        updateIndividualStatus(currentPatientData, "temperature");
        updateSensorStatus("tempStatus", "✅ Fetched", "normal");
    } else {
        updateSensorStatus("tempStatus", "❌ Failed", "critical");
    }
}

async function fetchHeartRate() {
    console.log("❤️ Fetching heart rate...");
    updateSensorStatus("heartStatus", "⏳ Fetching...", "waiting");
    
    const data = await fetchDataFromArduino();
    if (data && data.heartRate !== undefined) {
        currentPatientData.heartRate = parseInt(data.heartRate);
        document.getElementById("heart").textContent = data.heartRate + " BPM";
        updateIndividualStatus(currentPatientData, "heartRate");
        updateSensorStatus("heartStatus", "✅ Fetched", "normal");
    } else {
        updateSensorStatus("heartStatus", "❌ Failed", "critical");
    }
}

async function fetchOxygen() {
    console.log("🫁 Fetching oxygen level...");
    updateSensorStatus("oxygenStatus", "⏳ Fetching...", "waiting");
    
    const data = await fetchDataFromArduino();
    if (data && data.oxygen !== undefined) {
        currentPatientData.oxygen = parseInt(data.oxygen);
        document.getElementById("oxygen").textContent = data.oxygen + " %";
        updateIndividualStatus(currentPatientData, "oxygen");
        updateSensorStatus("oxygenStatus", "✅ Fetched", "normal");
    } else {
        updateSensorStatus("oxygenStatus", "❌ Failed", "critical");
    }
}

async function fetchHumidity() {
    console.log("💧 Fetching humidity...");
    updateSensorStatus("humidityStatus", "⏳ Fetching...", "waiting");
    
    const data = await fetchDataFromArduino();
    if (data && data.humidity !== undefined) {
        currentPatientData.humidity = parseInt(data.humidity);
        document.getElementById("humidity").textContent = data.humidity + " %";
        updateIndividualStatus(currentPatientData, "humidity");
        updateSensorStatus("humidityStatus", "✅ Fetched", "normal");
    } else {
        updateSensorStatus("humidityStatus", "❌ Failed", "critical");
    }
}

async function fetchFallDetection() {
    console.log("🧍‍♂️ Checking fall detection...");
    updateSensorStatus("fallStatus", "⏳ Checking...", "waiting");
    
    const data = await fetchDataFromArduino();
    if (data && data.fall !== undefined) {
        currentPatientData.fall = Boolean(data.fall);
        document.getElementById("fall").textContent = data.fall ? "Fall Detected!" : "Safe";
        updateIndividualStatus(currentPatientData, "fall");
        updateSensorStatus("fallStatus", data.fall ? "🚨 Alert" : "✅ Safe", data.fall ? "critical" : "normal");
        
        // ONLY SHOW ALERT FOR FALL DETECTION (Important)
        if (data.fall) {
            showAlert("🚨 FALL DETECTED!\n\nImmediate attention required!\nPatient may have fallen.");
        }
    } else {
        updateSensorStatus("fallStatus", "❌ Failed", "critical");
    }
}

// Fetch all sensors at once (SHOW ALERT - Important)
async function fetchAllSensors() {
    console.log("📡 Fetching all sensors data...");
    
    // Show loading state for all sensors
    updateAllSensorsStatus("⏳ Fetching...", "waiting");
    
    const data = await fetchDataFromArduino();
    if (data) {
        // Update all sensor values
        currentPatientData = {
            temperature: parseFloat(data.temperature),
            heartRate: parseInt(data.heartRate),
            oxygen: parseInt(data.oxygen),
            humidity: parseInt(data.humidity),
            fall: Boolean(data.fall)
        };
        
        updateDashboard(currentPatientData);
        updateAllSensorsStatus("✅ Fetched", "normal");
        isDataFetched = true;
        
        console.log("✅ All sensors data fetched successfully");
        
        
                 
    } else {
        updateAllSensorsStatus("❌ Failed", "critical");
        // Show error alert for connection issues
        showAlert("❌ Connection Failed\n\nCannot connect to sensors.\nPlease check Arduino and server.");
    }
}

// Common function to fetch data from Arduino (NO ALERTS HERE)
async function fetchDataFromArduino() {
    try {
        let response = await fetch("http://localhost:5000/data");
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        let data = await response.json();

        if (data.error) {
            console.error("Arduino Error:", data.error);
            return null;
        }

        console.log("📊 Data received:", data);
        return data;

    } catch (error) {
        console.error("❌ Error fetching data:", error);
        return null;
    }
}

// Update individual sensor status
function updateSensorStatus(elementId, text, className) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = text;
        element.className = `status ${className}`;
    }
}

// Update all sensors status
function updateAllSensorsStatus(text, className) {
    const sensors = ["tempStatus", "heartStatus", "oxygenStatus", "humidityStatus", "fallStatus"];
    sensors.forEach(sensor => {
        updateSensorStatus(sensor, text, className);
    });
}

// Dashboard values update karega
function updateDashboard(data) {
    if (!data) return;
    
    if (data.temperature !== null && data.temperature !== undefined) {
        document.getElementById("temp").textContent = data.temperature.toFixed(1) + " °C";
    }
    if (data.heartRate !== null && data.heartRate !== undefined) {
        document.getElementById("heart").textContent = data.heartRate + " BPM";
    }
    if (data.oxygen !== null && data.oxygen !== undefined) {
        document.getElementById("oxygen").textContent = data.oxygen + " %";
    }
    if (data.humidity !== null && data.humidity !== undefined) {
        document.getElementById("humidity").textContent = data.humidity + " %";
    }
    if (data.fall !== null && data.fall !== undefined) {
        document.getElementById("fall").textContent = data.fall ? "Fall Detected!" : "Safe";
    }

    updateIndividualStatus(data);
}

// Individual parameter status update karega
function updateIndividualStatus(data, specificSensor = null) {
    if (!data) return;
    
    const sensors = {
        temperature: () => {
            let tempStatus = document.getElementById("tempStatus");
            if (data.temperature >= 36 && data.temperature <= 37.5) {
                tempStatus.textContent = "✅ Normal";
                tempStatus.className = "status normal";
            } else {
                tempStatus.textContent = "⚠️ Critical";
                tempStatus.className = "status critical";
            }
        },
        heartRate: () => {
            let heartStatus = document.getElementById("heartStatus");
            if (data.heartRate >= 60 && data.heartRate <= 100) {
                heartStatus.textContent = "✅ Normal";
                heartStatus.className = "status normal";
            } else {
                heartStatus.textContent = "⚠️ Critical";
                heartStatus.className = "status critical";
            }
        },
        oxygen: () => {
            let oxygenStatus = document.getElementById("oxygenStatus");
            if (data.oxygen >= 94) {
                oxygenStatus.textContent = "✅ Normal";
                oxygenStatus.className = "status normal";
            } else {
                oxygenStatus.textContent = "⚠️ Critical";
                oxygenStatus.className = "status critical";
            }
        },
        humidity: () => {
            let humidityStatus = document.getElementById("humidityStatus");
            if (data.humidity >= 30 && data.humidity <= 60) {
                humidityStatus.textContent = "✅ Normal";
                humidityStatus.className = "status normal";
            } else {
                humidityStatus.textContent = "⚠️ Critical";
                humidityStatus.className = "status critical";
            }
        },
        fall: () => {
            let fallStatus = document.getElementById("fallStatus");
            if (!data.fall) {
                fallStatus.textContent = "✅ Normal";
                fallStatus.className = "status normal";
            } else {
                fallStatus.textContent = "🚨 Alert!";
                fallStatus.className = "status critical";
            }
        }
    };

    if (specificSensor && sensors[specificSensor]) {
        sensors[specificSensor]();
    } else {
        Object.keys(sensors).forEach(sensor => {
            if (sensors[sensor]) sensors[sensor]();
        });
    }
}

// Overall patient status check karega (SHOW ALERT - Important)
async function updateStatus() {
    console.log("✅ Checking patient status...");
    
    // Check if all sensors data is available
    const allDataFetched = Object.values(currentPatientData).every(value => value !== null);
    
    if (!allDataFetched) {
        showAlert("⚠️ Incomplete Data\n\nPlease fetch all sensor data first.");
        return;
    }
    
    let box = document.getElementById("resultBox");
    box.style.display = "flex";
    box.className = "animated-result waiting";
    box.innerHTML = `<div class="emoji">⏳</div>
                     <p>Analyzing Data...</p>
                     <span class="hint">Checking all health parameters</span>`;
    
    // Small delay for better UX
    setTimeout(() => {
        checkPatientStatus(currentPatientData);
    }, 1500);
}

// Overall patient status check karega (SHOW ALERT - Important)
function checkPatientStatus(data) {
    if (!data) return;
    
    let isNormal =
        (data.temperature >= 36 && data.temperature <= 37.5) &&
        (data.heartRate >= 60 && data.heartRate <= 100) &&
        (data.oxygen >= 94) &&
        (data.humidity >= 30 && data.humidity <= 60) &&
        (!data.fall);

    let box = document.getElementById("resultBox");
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

// Reset data function (SHOW ALERT - Important)
function resetData() {
    showAlert("🔄 Reset Patient Data\n\nThis will clear all current readings.");
    
    setTimeout(() => {
        if (confirm("Are you sure you want to reset all data?")) {
            // Reset form fields
            document.getElementById("patientName").value = "";
            document.getElementById("patientAge").value = "";
            document.getElementById("patientGender").selectedIndex = 0;
            document.getElementById("patientmobile").value = "";
            
            // Reset dashboard
            document.getElementById("temp").textContent = "-- °C";
            document.getElementById("heart").textContent = "-- BPM";
            document.getElementById("oxygen").textContent = "-- %";
            document.getElementById("humidity").textContent = "-- %";
            document.getElementById("fall").textContent = "--";
            
            // Reset status indicators
            document.querySelectorAll('.status').forEach(status => {
                status.textContent = "Click to Fetch";
                status.className = "status waiting";
            });
            
            // Reset result box
            let box = document.getElementById("resultBox");
            box.style.display = "none";
            
            // Reset global variables
            currentPatientData = {
                temperature: null,
                heartRate: null,
                oxygen: null,
                humidity: null,
                fall: null
            };
            isDataFetched = false;
            
            showAlert("✅ Data Reset Successful\n\nReady for new patient.");
        }
    }, 500);
}

// Print report function (SHOW ALERT - Important)
function printReport() {
    if (!isDataFetched) {
        showAlert("⚠️ Cannot Generate Report\n\nPlease fetch sensor data first.");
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
            </table>
            <div class="result-box">${resultText}</div>
            <button class="btn" onclick="window.print()">⬇️ Print PDF</button>
        </body>
        </html>
    `);
    reportWindow.document.close();
    
    
}

// Page load - Welcome message (SHOW ALERT - Important)
document.addEventListener('DOMContentLoaded', function() {
    console.log("🏥 Health Monitoring Dashboard Loaded");
    
    // Show welcome message
    setTimeout(() => {
        showAlert("🏥 Smart Health Monitoring System\n\nReady to monitor patient health parameters.");
    }, 1000);
});

// Scrolling text effect
function startScrolling() {
    const scrollTexts = document.querySelectorAll('.scroll-text');
    if (scrollTexts.length > 0) {
        let scrollPosition = 0;
        setInterval(() => {
            scrollPosition -= 1;
            if (scrollPosition < -scrollTexts[0].offsetWidth) {
                scrollPosition = 0;
            }
            const noteMessage = document.querySelector('.note-message');
            if (noteMessage) {
                noteMessage.style.transform = `translateX(${scrollPosition}px)`;
            }
        }, 30);
    }
}
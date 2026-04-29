// script.js
let video = document.getElementById('video');
let canvas = document.getElementById('canvas');
let ctx = canvas.getContext('2d');
let scanBtn = document.getElementById('scanBtn');
let stopBtn = document.getElementById('stopBtn');
let statusDiv = document.getElementById('status');
let messageP = document.getElementById('message');
let fileInput = document.getElementById('fileInput');
let uploadBtn = document.getElementById('uploadBtn');
let idList = document.getElementById('idList');
let newIdInput = document.getElementById('newId');
let addIdBtn = document.getElementById('addIdBtn');
let logList = document.getElementById('logList');
let clearLogBtn = document.getElementById('clearLogBtn');

let stream;
let scanning = false;
let registeredIDs = [];
let accessLogs = [];

// 로컬 스토리지에서 데이터 로드
function loadData() {
    registeredIDs = JSON.parse(localStorage.getItem('registeredIDs')) || [];
    // 기존 데이터가 문자열 배열이면 객체로 변환
    if (registeredIDs.length > 0 && typeof registeredIDs[0] === 'string') {
        registeredIDs = registeredIDs.map(id => ({ id: id, registeredAt: '알 수 없음' }));
        localStorage.setItem('registeredIDs', JSON.stringify(registeredIDs));
    }
    accessLogs = JSON.parse(localStorage.getItem('accessLogs')) || [];
    displayIDs();
    displayLogs();
}

// ID 목록 표시
function displayIDs() {
    idList.innerHTML = '';
    registeredIDs.forEach(id => {
        let li = document.createElement('li');
        li.textContent = id;
        idList.appendChild(li);
    });
}

// 로그 표시
function displayLogs() {
    logList.innerHTML = '';
    accessLogs.forEach(log => {
        let li = document.createElement('li');
        li.textContent = `${log.time} - ID: ${log.id} - ${log.result}`;
        idList.appendChild(li);
    });
}

// 로그 추가
function addLog(id, result) {
    let now = new Date().toLocaleString();
    accessLogs.push({ time: now, id: id, result: result });
    localStorage.setItem('accessLogs', JSON.stringify(accessLogs));
    displayLogs();
}

// 출입 체크
function checkAccess(id) {
    if (!/^\d{7}$/.test(id)) {
        updateStatus('invalid', '유효하지 않은 ID 형식');
        addLog(id, '거부 (형식 오류)');
        return;
    }
    if (registeredIDs.includes(id)) {
        updateStatus('granted', '출입 허가');
        addLog(id, '허가');
    } else {
        updateStatus('denied', '출입 거부');
        addLog(id, '거부');
    }
}

// 상태 업데이트
function updateStatus(type, message) {
    statusDiv.className = 'status ' + type;
    messageP.textContent = message;
    setTimeout(() => {
        statusDiv.className = 'status neutral';
        messageP.textContent = 'QR 코드를 스캔하세요.';
    }, 3000);
}

// 카메라 스캔
scanBtn.addEventListener('click', async () => {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        video.srcObject = stream;
        scanning = true;
        scanBtn.style.display = 'none';
        stopBtn.style.display = 'inline';
        scanQR();
    } catch (err) {
        messageP.textContent = '카메라 접근 실패: ' + err.message;
    }
});

stopBtn.addEventListener('click', () => {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
    }
    scanning = false;
    scanBtn.style.display = 'inline';
    stopBtn.style.display = 'none';
});

function scanQR() {
    if (!scanning) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let code = jsQR(imageData.data, imageData.width, imageData.height);
    if (code) {
        checkAccess(code.data);
        stopBtn.click();
    } else {
        requestAnimationFrame(scanQR);
    }
}

// 이미지 업로드
uploadBtn.addEventListener('click', () => {
    let file = fileInput.files[0];
    if (!file) {
        messageP.textContent = '파일을 선택하세요.';
        return;
    }
    let img = new Image();
    img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code) {
            checkAccess(code.data);
        } else {
            updateStatus('denied', 'QR 코드를 찾을 수 없습니다.');
        }
    };
    img.src = URL.createObjectURL(file);
});

// ID 등록
addIdBtn.addEventListener('click', () => {
    let newId = newIdInput.value.trim();
    if (!/^\d{7}$/.test(newId)) {
        alert('ID는 7자리 숫자여야 합니다.');
        return;
    }
    if (registeredIDs.includes(newId)) {
        alert('이미 등록된 ID입니다.');
        return;
    }
    registeredIDs.push(newId);
    localStorage.setItem('registeredIDs', JSON.stringify(registeredIDs));
    displayIDs();
    newIdInput.value = '';
    alert('ID가 등록되었습니다: ' + newId);
});

// 로그 초기화
clearLogBtn.addEventListener('click', () => {
    if (confirm('로그를 초기화하시겠습니까?')) {
        accessLogs = [];
        localStorage.setItem('accessLogs', JSON.stringify(accessLogs));
        displayLogs();
    }
});

// 초기 로드
loadData();
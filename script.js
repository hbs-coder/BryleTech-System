let inactivityTimer;

window.onload = () => {
    checkAuth();
    initSessionTimer();
    if (document.getElementById('pcGrid')) initInventory();
    if (document.getElementById('historyBody')) loadHistory();
    if (document.getElementById('signupForm')) initSignupLogic();
    if (document.getElementById('loginForm')) initLoginLogic();
};

const checkAuth = () => {
    const currentUser = sessionStorage.getItem('currentUser');
    const path = window.location.pathname;
    
    const isAuthPage = path.includes('login.html') || 
                       path.includes('signup.html') || 
                       path.includes('index.html') || 
                       path === '/';

    if (!currentUser && !isAuthPage) {
        console.log("Access Denied: Redirecting to Login");
        window.location.href = 'login.html';
    }
};

const initSignupLogic = () => {
    document.getElementById('signupForm').onsubmit = (e) => {
        e.preventDefault();
        const user = document.getElementById('user').value.trim();
        const pass = document.getElementById('pass').value;
        const confirmPass = document.getElementById('confirmPass').value;

        if (pass !== confirmPass) return alert("PASSWORDS DO NOT MATCH");

        let users = JSON.parse(localStorage.getItem('systemUsers') || '[]');
        if (users.find(u => u.username === user)) return alert("USERNAME ALREADY EXISTS");

        users.push({ username: user, password: pass });
        localStorage.setItem('systemUsers', JSON.stringify(users));
        alert("REGISTRATION SUCCESSFUL");
        window.location.href = 'login.html';
    };
};

const initLoginLogic = () => {
    document.getElementById('loginForm').onsubmit = (e) => {
        e.preventDefault();
        const user = document.getElementById('loginUser').value.trim();
        const pass = document.getElementById('loginPass').value;

        let users = JSON.parse(localStorage.getItem('systemUsers') || '[]');
        const validUser = users.find(u => u.username === user && u.password === pass);

        if (validUser) {
            sessionStorage.setItem('currentUser', user);
            window.location.href = 'dashboard.html';
        } else {
            alert("INVALID CREDENTIALS");
        }
    };
};

const getUserStorageKey = () => {
    const user = sessionStorage.getItem('currentUser') || 'guest';
    return `user_${user}_labHistory`;
};

const saveInventory = () => {
    const dateInput = document.getElementById('setupDate').value.toUpperCase();
    if (!dateInput) return alert("ENTER SYSTEM DATE");
    
    const storageKey = getUserStorageKey();
    const history = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const currentSession = [];
    document.querySelectorAll('.pc-individual-container').forEach((card, index) => {
        currentSession.push({
            pc: `PC ${index + 1}`,
            monitor: card.querySelector('.mon-check').checked,
            mouse: card.querySelector('.mouse-check').checked,
            keyboard: card.querySelector('.kbd-check').checked,
            unit: card.querySelector('.sys-check').checked,
            note: card.querySelector('.pc-note').value.trim() || "N/A" 
        });
    });

    history[dateInput] = currentSession;
    localStorage.setItem(storageKey, JSON.stringify(history));
    alert(`LOGS ARCHIVED FOR ACCOUNT: ${sessionStorage.getItem('currentUser')}`);
};

const loadHistory = () => {
    const storageKey = getUserStorageKey();
    const history = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const body = document.getElementById('historyBody');
    if (!body) return;

    const dates = Object.keys(history).reverse();
    if (dates.length === 0) {
        body.innerHTML = '<tr><td colspan="4" style="text-align:center;">NO ARCHIVED LOGS FOR THIS ACCOUNT</td></tr>';
        return;
    }

    body.innerHTML = dates.map(date => {
        const logs = history[date];
        const issues = logs.filter(l => !l.monitor || !l.mouse || !l.keyboard || !l.unit).length;
        return `
        <tr>
			<td class="neon-text-blue" style="font-weight:bold;">${date}</td>
			<td>21 STATIONS</td>
			<td class="${issues > 0 ? 'neon-text-red' : ''}">${issues} ISSUES DETECTED</td>
			<td>
				<div style="display: flex; gap: 5px;">
					<button class="tech-btn btn-blue" onclick="viewDateDetails('${date}')">OPEN</button>
					<button class="tech-btn btn-blue" onclick="exportPDF('${date}')" title="Export PDF"><i class="fa-solid fa-file-pdf"></i></button>
					<button class="tech-btn btn-blue" onclick="exportWord('${date}')" title="Export Word"><i class="fa-solid fa-file-word"></i></button>
					<button class="tech-btn btn-red" onclick="deleteDate('${date}')">DEL</button>
				</div>
			</td>
		</tr>`;
    }).join('');
};

const manualLogout = () => {
    sessionStorage.removeItem('currentUser');
    window.location.href = 'login.html';
};

const initInventory = () => {
    const grid = document.getElementById('pcGrid');
    if(!grid) return;
    grid.innerHTML = '';
    for (let i = 1; i <= 21; i++) {
        const card = document.createElement('div');
        card.className = 'pc-individual-container';
        card.innerHTML = `
            <div class="glow-line blue"></div>
            <div class="pc-id neon-text-blue" style="font-size: 1rem; margin-bottom: 10px;">PC ${i}</div>
            <div class="pc-controls">
                <label><input type="checkbox" class="mon-check" checked onchange="updateCounts()"> Monitor</label>
                <label><input type="checkbox" class="mouse-check" checked onchange="updateCounts()"> Mouse</label>
                <label><input type="checkbox" class="kbd-check" checked onchange="updateCounts()"> Keyboard</label>
                <label><input type="checkbox" class="sys-check" checked onchange="updateCounts()"> System Unit</label>
            </div>
            <input type="text" class="pc-note" placeholder="ADD NOTES..." style="width:100%; margin-top:10px; font-size:0.7rem;">
        `;
        grid.appendChild(card);
    }
    updateCounts();
};

const updateCounts = () => {
    const cards = document.querySelectorAll('.pc-individual-container');
    let mon = 0, mouse = 0, kbd = 0, sys = 0;

    cards.forEach(card => {
        const isMon = card.querySelector('.mon-check').checked;
        const isMse = card.querySelector('.mouse-check').checked;
        const isKbd = card.querySelector('.kbd-check').checked;
        const isSys = card.querySelector('.sys-check').checked;

        if (!isMon) mon++;
        if (!isMse) mouse++;
        if (!isKbd) kbd++;
        if (!isSys) sys++;

        if (!isMon || !isMse || !isKbd || !isSys) {
            card.classList.add('alert-red');
            card.querySelector('.glow-line').className = 'glow-line red';
        } else {
            card.classList.remove('alert-red');
            card.querySelector('.glow-line').className = 'glow-line blue';
        }
    });

    if(document.getElementById('monIssueCount')) {
        document.getElementById('monIssueCount').innerText = mon;
        document.getElementById('mouseIssueCount').innerText = mouse;
        document.getElementById('kbdIssueCount').innerText = kbd;
        document.getElementById('sysIssueCount').innerText = sys;
    }
};

const viewDateDetails = (date) => {
    const history = JSON.parse(localStorage.getItem(getUserStorageKey()) || '{}');
    const data = history[date];
    
    let mon = 0, mouse = 0, kbd = 0, sys = 0;
    data.forEach(r => {
        if (!r.monitor) mon++;
        if (!r.mouse) mouse++;
        if (!r.keyboard) kbd++;
        if (!r.unit) sys++;
    });

    const overlay = document.createElement('div');
    overlay.className = "tech-bg";
    overlay.style = "position:fixed; top:0; left:0; width:100vw; height:100vh; z-index:2000; overflow-y:auto; padding:20px; box-sizing: border-box;";

    let gridHTML = `
    <div class="main-panel" style="width: 100%; max-width: none; margin: 0;">
        <header style="display:flex; justify-content:space-between; padding:10px 20px; align-items: center;">
            <h1 class="neon-text-blue" style="margin:0; font-size: 1.5rem;">ARCHIVE: ${date}</h1>
            <button class="tech-btn btn-red" onclick="this.closest('.tech-bg').remove()">CLOSE</button>
        </header>
        <div class="pc-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 15px; padding: 20px;">`;

    data.forEach(r => {
        const hasIssue = !r.monitor || !r.mouse || !r.keyboard || !r.unit;
        gridHTML += `
            <div class="pc-individual-container ${hasIssue ? 'alert-red' : ''}" style="width: auto;">
                <div class="glow-line ${hasIssue ? 'red' : 'blue'}"></div>
                <div class="pc-id neon-text-blue">${r.pc}</div>
                <div class="pc-controls" style="pointer-events: none; font-size: 0.8rem;">
                    <div>${r.monitor ? '✔' : '✖'} Monitor</div>
                    <div>${r.mouse ? '✔' : '✖'} Mouse</div>
                    <div>${r.keyboard ? '✔' : '✖'} Keyboard</div>
                    <div>${r.unit ? '✔' : '✖'} System</div>
                </div>
                <div style="margin-top: 10px; font-size: 0.7rem; border-top: 1px solid var(--glass-border); pt: 5px; color: #aaa;">
                    NOTE: <span style="color: var(--text-main);">${r.note || 'N/A'}</span>
                </div>
            </div>`;
    });

    gridHTML += `</div></div>`;
    overlay.innerHTML = gridHTML;
    document.body.appendChild(overlay);
};

const deleteDate = (date) => {
    if(confirm("DELETE THIS LOG?")) {
        const key = getUserStorageKey();
        let history = JSON.parse(localStorage.getItem(key) || '{}');
        delete history[date];
        localStorage.setItem(key, JSON.stringify(history));
        loadHistory();
    }
};

const initSessionTimer = () => {
    if (sessionStorage.getItem('currentUser')) {
        window.onmousemove = resetTimer;
        window.onmousedown = resetTimer;
        resetTimer();
    }
};

const resetTimer = () => {
    clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(() => {
        sessionStorage.removeItem('currentUser');
        window.location.href = 'login.html';
    }, 600000);
};

const toggleVisibility = (id, icon) => {
    const el = document.getElementById(id);
    if (el.type === 'password') {
        el.type = 'text';
        icon.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
        el.type = 'password';
        icon.classList.replace('fa-eye-slash', 'fa-eye');
    }
};

window.onload = () => {
    checkAuth();
    initSessionTimer();

    if (document.getElementById('setupDate')) {
        setCurrentDate();
    }

    if (document.getElementById('pcGrid')) initInventory();
    if (document.getElementById('historyBody')) loadHistory();
    if (document.getElementById('signupForm')) initSignupLogic();
    if (document.getElementById('loginForm')) initLoginLogic();
};

const setCurrentDate = () => {
    const dateInput = document.getElementById('setupDate');
    const now = new Date();
    
    const options = { year: 'numeric', month: 'long', day: '2-digit' };

    const formattedDate = now.toLocaleDateString('en-US', options).toUpperCase();
    
    dateInput.value = formattedDate;
};

const exportPDF = (date) => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    const storageKey = getUserStorageKey(); 
    const history = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const data = history[date];

    if (!data) return alert("DATA NOT FOUND");

    const tableColumn = ["PC STATION", "MONITOR", "MOUSE", "KEYBOARD", "SYSTEM UNIT", "NOTES"];
    const tableRows = [];

    data.forEach(r => {
        const rowData = [
            r.pc,
            r.monitor ? "OK" : "ISSUE",
            r.mouse ? "OK" : "ISSUE",
            r.keyboard ? "OK" : "ISSUE",
            r.unit ? "OK" : "ISSUE",
            r.note || "N/A"
        ];
        tableRows.push(rowData);
    });

    doc.setFontSize(16);
    doc.text(`LAB B INVENTORY LOG: ${date}`, 14, 15);

    doc.autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 22,
        theme: 'grid',
        styles: { 
            font: "helvetica", 
            fontSize: 10,
            halign: 'center' 
        },
        columnStyles: {
            0: { halign: 'left' }, 
            5: { halign: 'left' } 
        },
        headStyles: { 
            fillColor: [0, 242, 255], 
            textColor: [0, 0, 0] 
        }
    });

    doc.save(`LabB_Log_${date.replace(/ /g, '_')}.pdf`);
};
const exportWord = (date) => {
    const history = JSON.parse(localStorage.getItem(getUserStorageKey()) || '{}');
    const data = history[date];
    if (!data) return alert("DATA NOT FOUND");

    let htmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>Inventory Log</title>
    <style>
        table { border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; }
        th, td { border: 1px solid black; padding: 8px; text-align: center; font-size: 12px; }
        th { background-color: #00f2ff; font-weight: bold; }
        .title { font-size: 16px; font-weight: bold; margin-bottom: 20px; text-align: left; }
    </style>
    </head>
    <body>
        <div class="title">LAB B INVENTORY LOG: ${date}</div>
        <table>
            <thead>
                <tr>
                    <th>PC STATION</th>
                    <th>MONITOR</th>
                    <th>MOUSE</th>
                    <th>KEYBOARD</th>
                    <th>SYSTEM UNIT</th>
                    <th>NOTES</th>
                </tr>
            </thead>
            <tbody>
                ${data.map(r => `
                    <tr>
                        <td style="text-align:left;">${r.pc}</td>
                        <td>${r.monitor ? 'OK' : 'ISSUE'}</td>
                        <td>${r.mouse ? 'OK' : 'ISSUE'}</td>
                        <td>${r.keyboard ? 'OK' : 'ISSUE'}</td>
                        <td>${r.unit ? 'OK' : 'ISSUE'}</td>
                        <td style="text-align:left;">${r.note || 'N/A'}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    </body>
    </html>`;

    const blob = new Blob(['\ufeff', htmlContent], {
        type: 'application/msword'
    });
    
    saveAs(blob, `LabB_Log_${date.replace(/ /g, '_')}.doc`);
};

const filterHistory = () => {
    const input = document.getElementById('historySearch');
    const filter = input.value.toUpperCase();
    const table = document.querySelector('.tech-table');
    const tr = table.getElementsByTagName('tr');
	
    for (let i = 1; i < tr.length; i++) {
        const td = tr[i].getElementsByTagName('td')[0];
        if (td) {
            const txtValue = td.textContent || td.innerText;
            if (txtValue.toUpperCase().indexOf(filter) > -1) {
                tr[i].style.display = "";
            } else {
                tr[i].style.display = "none";
            }
        }
    }
};
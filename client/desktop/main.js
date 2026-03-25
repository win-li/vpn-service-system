const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
    resizable: false,
    title: 'VPN Client',
  });

  mainWindow.loadFile('index.html');
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC 处理
ipcMain.handle('login', async (event, email, password) => {
  const response = await fetch('http://154.81.15.46:3000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return response.json();
});

ipcMain.handle('get-nodes', async (event, token) => {
  const response = await fetch('http://154.81.15.46:3000/api/v1/vpn/nodes', {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  return response.json();
});

ipcMain.handle('get-config', async (event, token, nodeId, protocol) => {
  const response = await fetch(
    `http://154.81.15.46:3000/api/v1/vpn/config?nodeId=${nodeId}&protocol=${protocol}`,
    { headers: { 'Authorization': `Bearer ${token}` } }
  );
  return response.json();
});
const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = 3000;

const SRC_DIR = path.join(__dirname, 'src');

// Función para obtener la última fecha/hora de modificación de la carpeta src
function getLastActionTime() {
  const files = fs.readdirSync(SRC_DIR);
  let lastTime = 0;
  files.forEach(filename => {
    const filePath = path.join(SRC_DIR, filename);
    try {
      const stats = fs.statSync(filePath);
      if (stats.mtimeMs > lastTime) lastTime = stats.mtimeMs;
      if (stats.ctimeMs > lastTime) lastTime = stats.ctimeMs;
    } catch {}
  });
  // También considerar la fecha de la carpeta src (por si se elimina un archivo)
  try {
    const dirStats = fs.statSync(SRC_DIR);
    if (dirStats.mtimeMs > lastTime) lastTime = dirStats.mtimeMs;
    if (dirStats.ctimeMs > lastTime) lastTime = dirStats.ctimeMs;
  } catch {}
  return lastTime ? new Date(lastTime) : null;
}

// Endpoint para obtener la última acción (subida/eliminación) en src
app.get('/api/last-action', (req, res) => {
  const lastAction = getLastActionTime();
  if (!lastAction) return res.json({ lastAction: null });
  res.json({ lastAction });
});

// Servir archivos estáticos (frontend)
app.use(express.static(__dirname));

// Endpoint para listar archivos en /src
app.get('/api/files', (req, res) => {
  fs.readdir(SRC_DIR, (err, files) => {
    if (err) {
      return res.status(500).json({ error: 'No se pudo leer la carpeta.' });
    }
    const fileInfos = files
      .map(filename => {
        const filePath = path.join(SRC_DIR, filename);
        try {
          const stats = fs.statSync(filePath);
          if (!stats.isFile()) return null;
          return {
            name: filename,
            size: stats.size,
            mtime: stats.mtime
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean);
    res.json(fileInfos);
  });
});

// Endpoint para descargar archivos
app.get('/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(SRC_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).send('Archivo no encontrado');
  }
  res.download(filePath);
});

app.listen(PORT, () => {
  console.log(`Medina_Server corriendo en http://localhost:${PORT}`);
});

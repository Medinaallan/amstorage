// ...existing code...
document.addEventListener('DOMContentLoaded', () => {
  const fileList = document.getElementById('file-list');
  const statFiles = document.getElementById('stat-files');
  const statSize = document.getElementById('stat-size');
  const statLast = document.getElementById('stat-last');
  const fileCountBadge = document.getElementById('file-count-badge');
  const searchInput = document.getElementById('searchInput');
  const notification = document.getElementById('notification');
  const notificationText = document.getElementById('notification-text');

  let allFiles = [];

  function showNotification(msg, type = 'success') {
    notification.className = `alert alert-${type} d-block position-fixed top-0 start-50 translate-middle-x mt-3 shadow`;
    notificationText.textContent = msg;
    setTimeout(() => {
      notification.classList.add('d-none');
    }, 2500);
  }

  function renderTable(files) {
    fileList.innerHTML = '';
    if (!files.length) {
      fileList.innerHTML = '<tr><td colspan="4" class="text-center">No hay archivos disponibles.</td></tr>';
      fileCountBadge.textContent = '0 archivos';
      return;
    }
    files.forEach(file => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><i class="bi ${getFileIcon(file.name)} me-2"></i>${file.name}</td>
        <td class="text-end">${formatBytes(file.size)}</td>
        <td class="text-end">${formatDate(file.mtime)}</td>
        <td class="text-center">
          <a href="/download/${encodeURIComponent(file.name)}" class="btn btn-success btn-sm" download>
            <i class="bi bi-download"></i> Descargar
          </a>
        </td>
      `;
      // Notificación visual al descargar
      tr.querySelector('a').addEventListener('click', () => {
        showNotification(`Descargando: ${file.name}`);
      });
      fileList.appendChild(tr);
    });
    fileCountBadge.textContent = `${files.length} archivo${files.length === 1 ? '' : 's'}`;
  }

  function updateStats(files) {
    statFiles.textContent = files.length;
    statSize.textContent = formatBytes(files.reduce((acc, f) => acc + f.size, 0));
    // La fecha/hora de última acción se actualiza solo desde el endpoint /api/last-action
  }

  function filterFiles(query) {
    query = query.trim().toLowerCase();
    if (!query) return allFiles;
    return allFiles.filter(f => f.name.toLowerCase().includes(query));
  }

  fetch('/api/files')
    .then(res => res.json())
    .then(files => {
      allFiles = files;
      renderTable(files);
      updateStats(files);
    })
    .catch(() => {
      fileList.innerHTML = '<tr><td colspan="4" class="text-center text-danger">Error al cargar archivos.</td></tr>';
      statFiles.textContent = '0';
      statSize.textContent = '0 B';
      statLast.textContent = '-';
      fileCountBadge.textContent = '0 archivos';
    });

  // Obtener la última acción (subida/eliminación) en src
  function updateLastAction() {
    fetch('/api/last-action')
      .then(res => res.json())
      .then(data => {
        if (data.lastAction) {
          statLast.textContent = formatDate(data.lastAction);
        } else {
          statLast.textContent = '-';
        }
      });
  }
  updateLastAction();

  searchInput.addEventListener('input', e => {
    const filtered = filterFiles(e.target.value);
    renderTable(filtered);
    updateStats(filtered);
    updateLastAction();
  });
});

function getFileIcon(filename) {
  const ext = filename.split('.').pop().toLowerCase();
  if (["jpg","jpeg","png","gif","bmp","svg","webp"].includes(ext)) return "bi-file-image text-warning";
  if (["xlsx","xls","csv"].includes(ext)) return "bi-file-earmark-excel text-success";
  if (["doc","docx","odt"].includes(ext)) return "bi-file-earmark-word text-primary";
  if (["ppt","pptx","odp"].includes(ext)) return "bi-file-earmark-ppt text-danger";
  if (["pdf"].includes(ext)) return "bi-file-earmark-pdf text-danger";
  if (["zip","rar","7z","tar","gz"].includes(ext)) return "bi-file-earmark-zip text-secondary";
  if (["txt","md","rtf"].includes(ext)) return "bi-file-earmark-text text-info";
  if (["mp3","wav","ogg","flac"].includes(ext)) return "bi-file-music text-warning";
  if (["mp4","avi","mov","wmv","mkv","webm"].includes(ext)) return "bi-file-play text-danger";
  if (["js","ts","json","xml","html","css","c","cpp","h","py","java","php","sh","bat"].includes(ext)) return "bi-filetype-js text-warning";
  return "bi-file-earmark text-light";
}
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}


function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString('es-ES');
}

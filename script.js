const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const attachBtn = document.getElementById('attach-btn');
const attachMenu = document.getElementById('attach-menu');
const imageInput = document.getElementById('image-input');
const documentInput = document.getElementById('document-input');
const imagePreview = document.getElementById('image-preview');
let attachedImageFile = null;
let attachedDocumentFile = null;

// Toggle menu +
attachBtn.addEventListener('click', function(e) {
  e.stopPropagation();
  attachMenu.style.display = attachMenu.style.display === 'block' ? 'none' : 'block';
});
document.addEventListener('click', function(e) {
  if (!attachBtn.contains(e.target) && !attachMenu.contains(e.target)) {
    attachMenu.style.display = 'none';
  }
});

// Trigger input file saat klik Gambar
document.querySelectorAll('.attach-menu-btn')[1].addEventListener('click', function() {
  attachMenu.style.display = 'none';
  imageInput.click();
});

// Trigger input file saat klik Document
document.querySelectorAll('.attach-menu-btn')[0].addEventListener('click', function() {
  attachMenu.style.display = 'none';
  documentInput.click();
});

// Preview gambar di atas textarea
imageInput.addEventListener('change', function() {
  const file = this.files[0];
  attachedImageFile = file || null;
  attachedDocumentFile = null; // hanya satu file yang boleh aktif
  imagePreview.innerHTML = '';
  if (file) {
    const box = document.createElement('div');
    box.className = 'image-preview-box';

    const img = document.createElement('img');
    img.src = URL.createObjectURL(file);

    const info = document.createElement('div');
    info.className = 'image-preview-info';
    info.textContent = file.name;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'image-preview-remove';
    removeBtn.innerHTML = '&times;';
    removeBtn.title = 'Hapus file';
    removeBtn.onclick = function() {
      attachedImageFile = null;
      imageInput.value = '';
      imagePreview.innerHTML = '';
    };

    box.appendChild(img);
    box.appendChild(info);
    box.appendChild(removeBtn);
    imagePreview.appendChild(box);
  }
});

// Preview dokumen di atas textarea
documentInput.addEventListener('change', function() {
  if (attachedImageFile) {
    alert("You can't mix document and image, please choose only one type of file");
    this.value = '';
    return;
  }
  const file = this.files[0];
  attachedDocumentFile = file || null;
  attachedImageFile = null; // hanya satu file yang boleh aktif
  imagePreview.innerHTML = '';
  if (file) {
    const box = document.createElement('div');
    box.className = 'image-preview-box';

    // Icon dokumen
    const icon = document.createElement('span');
    icon.innerHTML = '&#128196;';
    icon.style.fontSize = '32px';
    icon.style.marginRight = '10px';

    const info = document.createElement('div');
    info.className = 'image-preview-info';
    info.textContent = file.name;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'image-preview-remove';
    removeBtn.innerHTML = '&times;';
    removeBtn.title = 'Hapus file';
    removeBtn.onclick = function() {
      attachedDocumentFile = null;
      documentInput.value = '';
      imagePreview.innerHTML = '';
    };

    box.appendChild(icon);
    box.appendChild(info);
    box.appendChild(removeBtn);
    imagePreview.appendChild(box);
  }
});

// Auto resize textarea
input.addEventListener('input', function() {
  this.style.height = 'auto';
  this.style.height = (this.scrollHeight) + 'px';
});

// Enter = submit, Shift+Enter = baris baru
input.addEventListener('keydown', function(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
});

// Submit handler
form.addEventListener('submit', async function (e) {
  e.preventDefault();

  // Simpan file ke variabel lokal sebelum reset
  const fileToSendImage = attachedImageFile;
  const fileToSendDoc = attachedDocumentFile;

  // Reset file & preview LANGSUNG setelah submit
  attachedImageFile = null;
  attachedDocumentFile = null;
  imageInput.value = '';
  documentInput.value = '';
  imagePreview.innerHTML = '';

  const userMessage = input.value.trim();
  if (!userMessage && !fileToSendImage && !fileToSendDoc) return;

  appendMessage('user', userMessage || '[File]');
  input.value = '';
  input.style.height = 'auto';

  // Tampilkan "Thinking..."
  const tempBotMsg = appendMessage('bot', 'Thinking...');

  try {
    let response, data;
    if (fileToSendImage) {
      const formData = new FormData();
      formData.append('image', fileToSendImage);
      formData.append('prompt', userMessage);

      response = await fetch('http://localhost:3000/generate-from-image', {
        method: 'POST',
        body: formData
      });
    } else if (fileToSendDoc) {
      const formData = new FormData();
      formData.append('document', fileToSendDoc);
      formData.append('prompt', userMessage || '');

      response = await fetch('http://localhost:3000/generate-from-document', {
        method: 'POST',
        body: formData
      });
    } else {
      response = await fetch('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: userMessage }
          ]
        }),
      });
    }

    if (!response.ok) throw new Error('Network response was not ok');
    data = await response.json();

    if (data && data.result) {
      updateMessage(tempBotMsg, data.result, true);
    } else {
      updateMessage(tempBotMsg, 'Sorry, no response received.', true);
    }
  } catch (err) {
    updateMessage(tempBotMsg, 'Failed to get response from server.', true);
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  if (sender === 'bot') {
    msg.innerHTML = formatBotResponse(text);
  } else {
    msg.textContent = text;
  }
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}

function updateMessage(msgNode, newText, isBot = false) {
  if (msgNode) {
    if (isBot) {
      msgNode.innerHTML = formatBotResponse(newText);
    } else {
      msgNode.textContent = newText;
    }
  }
}

// Markdown formatter (boleh pakai versi kamu sebelumnya)
function formatBotResponse(text) {
  let safe = text.replace(/[&<>]/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;'
  }[s]));
  safe = safe.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
  safe = safe.replace(/(\*|_)(.*?)\1/g, '<i>$2</i>');
  safe = safe.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

  const lines = safe.split('\n');
  let html = '';
  let listStack = [];

  function closeLists(currentIndent = 0) {
    while (listStack.length && listStack[listStack.length - 1].indent >= currentIndent) {
      html += listStack.pop().type === 'ol' ? '</ol>' : '</ul>';
    }
  }

  lines.forEach(line => {
    const indentMatch = line.match(/^(\s*)/);
    const indent = indentMatch ? indentMatch[1].length : 0;

    let match = line.match(/^\s*(\d+)\.\s+(.*)/);
    if (match) {
      if (!listStack.length || listStack[listStack.length - 1].type !== 'ol' || listStack[listStack.length - 1].indent < indent) {
        html += '<ol>';
        listStack.push({ type: 'ol', indent });
      } else if (listStack[listStack.length - 1].indent > indent) {
        closeLists(indent);
        if (!listStack.length || listStack[listStack.length - 1].type !== 'ol') {
          html += '<ol>';
          listStack.push({ type: 'ol', indent });
        }
      }
      html += `<li>${match[2]}</li>`;
      return;
    }

    match = line.match(/^\s*[\-\*]\s+(.*)/);
    if (match) {
      if (!listStack.length || listStack[listStack.length - 1].type !== 'ul' || listStack[listStack.length - 1].indent < indent) {
        html += '<ul>';
        listStack.push({ type: 'ul', indent });
      } else if (listStack[listStack.length - 1].indent > indent) {
        closeLists(indent);
        if (!listStack.length || listStack[listStack.length - 1].type !== 'ul') {
          html += '<ul>';
          listStack.push({ type: 'ul', indent });
        }
      }
      html += `<li>${match[1]}</li>`;
      return;
    }

    closeLists(0);

    if (line.trim() === '') {
      html += '<br>';
    } else {
      html += `<div>${line}</div>`;
    }
  });

  closeLists(0);
  return html;
}

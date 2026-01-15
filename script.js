document.addEventListener('DOMContentLoaded', () => {
    // Theme Toggle Logic
    const themeToggle = document.getElementById('themeToggle');
    const body = document.body;

    // Check saved preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        body.classList.add('light-mode');
        themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
    } else {
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }

    themeToggle.addEventListener('click', () => {
        body.classList.toggle('light-mode');

        if (body.classList.contains('light-mode')) {
            localStorage.setItem('theme', 'light');
            themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
        } else {
            localStorage.setItem('theme', 'dark');
            themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
        }
    });

    const imageInput = document.getElementById('imageInput');
    const dropArea = document.getElementById('dropArea');
    const controls = document.getElementById('controls');
    const previewArea = document.getElementById('previewArea');
    const slicesContainer = document.getElementById('slicesContainer');
    const explodeBtn = document.getElementById('explodeBtn');
    const downloadAllBtn = document.getElementById('downloadAllBtn');

    let originalImage = null;
    let slicedImages = [];

    // Drag and Drop Effects
    const glassPanel = dropArea.querySelector('.glass-panel');

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropArea.addEventListener(eventName, highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, unhighlight, false);
    });

    function highlight(e) {
        glassPanel.classList.add('dragover');
    }

    function unhighlight(e) {
        glassPanel.classList.remove('dragover');
    }

    dropArea.addEventListener('drop', handleDrop, false);

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    }

    imageInput.addEventListener('change', function () {
        handleFiles(this.files);
    });

    function handleFiles(files) {
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                processImage(file);
            }
        }
    }

    function processImage(file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const img = new Image();
            img.onload = function () {
                originalImage = img;
                sliceImage(img);
                showControls();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    function sliceImage(img) {
        slicedImages = [];
        slicesContainer.innerHTML = '';

        const sliceHeight = img.naturalHeight / 4;
        const width = img.naturalWidth;

        for (let i = 0; i < 4; i++) {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = sliceHeight;
            const ctx = canvas.getContext('2d');

            // Draw slice: source image, source x, source y, source width, source height, dest x, dest y, dest width, dest height
            ctx.drawImage(img, 0, i * sliceHeight, width, sliceHeight, 0, 0, width, sliceHeight);

            // Convert to high quality PNG to avoid compression artifacts
            const dataUrl = canvas.toDataURL('image/png');
            slicedImages.push(dataUrl);

            // Create Wrapper
            const wrapper = document.createElement('div');
            wrapper.className = 'slice-wrapper';

            // Create Image Element for display
            const sliceImg = document.createElement('img');
            sliceImg.src = dataUrl;
            sliceImg.className = 'slice-img';
            sliceImg.alt = `Slice ${i + 1}`;

            // Create Copy Button
            const copyBtn = document.createElement('button');
            copyBtn.className = 'copy-slice-btn';
            copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
            copyBtn.title = 'Copy this slice';

            copyBtn.addEventListener('click', async (e) => {
                e.stopPropagation(); // Prevent drag events if any
                try {
                    // Convert dataUrl to Blob
                    const res = await fetch(dataUrl);
                    const blob = await res.blob();

                    await navigator.clipboard.write([
                        new ClipboardItem({ 'image/png': blob })
                    ]);

                    // Feedback
                    const originalIcon = copyBtn.innerHTML;
                    copyBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
                    copyBtn.style.background = '#10b981'; // Green

                    setTimeout(() => {
                        copyBtn.innerHTML = originalIcon;
                        copyBtn.style.background = '';
                    }, 1500);

                } catch (err) {
                    console.error('Copy failed', err);
                    alert('Failed to copy. Requires HTTPS/Localhost.');
                }
            });

            wrapper.appendChild(sliceImg);
            wrapper.appendChild(copyBtn);
            slicesContainer.appendChild(wrapper);
        }
    }

    function showControls() {
        controls.classList.remove('hidden');
        previewArea.classList.remove('hidden');

        // Scroll to results smoothly
        setTimeout(() => {
            previewArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
    }

    // Toggle Explode View
    explodeBtn.addEventListener('click', () => {
        slicesContainer.classList.toggle('exploded');
    });

    // Download All
    downloadAllBtn.addEventListener('click', () => {
        slicedImages.forEach((dataUrl, index) => {
            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = `slice_${index + 1}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    });

    // Download Zip
    const downloadZipBtn = document.getElementById('downloadZipBtn');

    downloadZipBtn.addEventListener('click', async () => {
        if (slicedImages.length === 0) return;

        const originalText = downloadZipBtn.innerHTML;
        downloadZipBtn.innerHTML = '<span class="icon"><i class="fa-solid fa-circle-notch fa-spin"></i></span> Zipping...';
        downloadZipBtn.disabled = true;

        try {
            const zip = new JSZip();
            const folder = zip.folder("slices");

            // Add images to zip
            const promises = slicedImages.map(async (dataUrl, index) => {
                const res = await fetch(dataUrl);
                const blob = await res.blob();
                folder.file(`slice_${index + 1}.png`, blob);
            });

            await Promise.all(promises);

            const content = await zip.generateAsync({ type: "blob" });

            // Trigger download
            const link = document.createElement('a');
            link.href = URL.createObjectURL(content);
            link.download = "slices.zip";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);

            downloadZipBtn.innerHTML = '<span class="icon"><i class="fa-solid fa-check"></i></span> Done!';
            setTimeout(() => {
                downloadZipBtn.innerHTML = originalText;
                downloadZipBtn.disabled = false;
            }, 2000);

        } catch (err) {
            console.error('Zip failed:', err);
            downloadZipBtn.innerHTML = '<span class="icon"><i class="fa-solid fa-xmark"></i></span> Error';
            setTimeout(() => {
                downloadZipBtn.innerHTML = originalText;
                downloadZipBtn.disabled = false;
            }, 2000);
        }
    });
});

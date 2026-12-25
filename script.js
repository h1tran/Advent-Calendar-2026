let adventContent = {};
let preloadedAssets = [];
let order = [7, 10, 14, 5, 23, 8, 4, 1, 19, 21, 6, 2, 22, 25, 16, 9, 17, 20, 24, 13, 15, 11, 12, 18, 3];

const modalContainer = document.getElementById('modal-container');
const container = document.getElementById('snow-container');
const openedDaysStorageKey = 'adventCalendarOpenedDays';
const flakeCount = 80;

let openedDays = loadOpenedDays();
let today = new Date();

// Lock calendar days progressively until December 25th
let currentDay = 0;

if (today.getFullYear() === 2026) {
    if (today.getMonth() === 11) {
        currentDay = today.getDate();
        // Lock today's day until 8 AM local time
        if (today.getHours() < 8) {
            currentDay--;
        }
        // currentDay = 25;
    } else if (today > new Date(2026, 11, 25, 8, 0, 0)) {
        currentDay = 25;
    }
} else {
    currentDay = 25;
}

modalContainer.addEventListener('click', (event) => {
    if (event.target === modalContainer) {
        closeModal();
    }
});

function init() {
    let calendar = document.getElementById('calendar');

    calendar.addEventListener('click', (event) => {
        let square = event.target.closest('.calendar_square');
        if (!square || Number(square.dataset.day) > currentDay) return;
        let day = Number(square.dataset.day);
        openedDays.add(day);
        square.classList.remove('rotating-border');
        square.classList.add('completed');
        saveOpenedDays();
        createModal(day);
    });

    order.forEach((date_number) => {
        let calendar_square = document.createElement('div');
        calendar_square.classList.add('calendar_square');
        calendar_square.dataset.day = date_number;
        calendar_square.innerText = date_number;

        if (date_number > currentDay) {
            calendar_square.classList.add('locked');
        } else {
            calendar_square.classList.add('unlocked');
            if (openedDays.has(date_number)) {
                calendar_square.classList.add('completed');
            } else {
                calendar_square.classList.add('rotating-border');
            }
        }

        calendar.appendChild(calendar_square);
    });
}

function loadOpenedDays() {
    try {
        const storedDays = localStorage.getItem(openedDaysStorageKey);
        if (!storedDays) return new Set();

        const parsedDays = JSON.parse(storedDays);
        if (!Array.isArray(parsedDays)) {
            throw new Error('Stored opened days must be an array');
        }

        return new Set(parsedDays.map(Number).filter(day => order.includes(day)));
    } catch (error) {
        console.error('Failed to load opened calendar days from browser storage', error);
        return new Set();
    }
}

function saveOpenedDays() {
    try {
        localStorage.setItem(openedDaysStorageKey, JSON.stringify([...openedDays]));
    } catch (error) {
        console.error('Failed to save opened calendar days to browser storage', error);
    }
}

async function loadContent() {
    const response = await fetch('./content.json');
    if (!response.ok) {
        throw new Error('Failed to load content.json');
    }

    adventContent = await response.json();
}

function preloadAllAssets() {
    Object.values(adventContent).forEach(content => {
        content.media.forEach(item => {
            let asset;

            if (item.type === 'image') {
                asset = new Image();
                asset.src = item.src;
            }

            if (item.type === 'video' || item.type === 'audio') {
                asset = document.createElement(item.type);
                asset.preload = 'auto';
                asset.src = item.src;
                asset.load();
            }
            if(item.type === 'html') {
                asset = document.createElement('iframe');
                asset.src = item.src;
                asset.style.display = 'none';
            }

            if (asset) {
                preloadedAssets.push(asset);
            }
        });
    });
}

function parsePoemText(rawText, author = '') {
    const sections = rawText
        .replace(/\r\n/g, '\n')
        .trim()
        .split(/\n\s*\n/)
        .map(block => block.trim())
        .filter(Boolean);

    const title = sections[0] || '';
    const verses = sections.slice(1);

    return {
        title,
        subtitle: '(Special Poem For Advent Calendar)',
        author: author ? `By ${author}` : '',
        verses
    };
}

function createPoemElement({ title, subtitle, author, verses }) {
    const poemBox = document.createElement('div');
    poemBox.className = 'poem-box';

    const topInfo = document.createElement('div');
    topInfo.className = 'top-info';

    if (title) {
        const mainTitle = document.createElement('div');
        mainTitle.className = 'main-title';
        mainTitle.textContent = title;
        topInfo.appendChild(mainTitle);
    }

    if (subtitle) {
        const subTitle = document.createElement('div');
        subTitle.className = 'sub-title';
        subTitle.textContent = subtitle;
        topInfo.appendChild(subTitle);
    }

    if (author) {
        const authorName = document.createElement('div');
        authorName.className = 'author-name';
        authorName.textContent = author;
        topInfo.appendChild(authorName);
    }

    const poemText = document.createElement('div');
    poemText.className = 'poem-text';

    const dotsRow = document.createElement('div');
    dotsRow.className = 'dots-row';

    const dots = verses.map(() => {
        const dot = document.createElement('span');
        dot.className = 'dot';
        dotsRow.appendChild(dot);
        return dot;
    });

    poemBox.append(topInfo, poemText, dotsRow);

    let step = 0;
    let busy = false;

    function makeArrow(isFirst = false) {
        const arrow = document.createElement('span');
        arrow.className = isFirst ? 'next-arrow first' : 'next-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.innerHTML = `${isFirst ? '<span>Click</span>' : ''}<svg viewBox="0 0 12 12"><polygon points="1,2 11,2 6,10"/></svg>`;
        return arrow;
    }

    function clearArrow() {
        const oldArrow = poemText.querySelector('.next-arrow');
        if (oldArrow) oldArrow.remove();
    }

    function updateDots() {
        dots.forEach((dot, idx) => {
            dot.classList.toggle('done', idx < step);
        });
    }

    function setupPoem() {
        poemText.innerHTML = '';
        step = 0;
        busy = false;

        verses.forEach((verse, idx) => {
            const p = document.createElement('p');
            p.className = 'verse-block';

            const lines = verse.split('\n');
            lines.forEach((line, lineIdx) => {
                const words = line.split(' ');
                words.forEach((word, wordIdx) => {
                    const wordSpan = document.createElement('span');
                    wordSpan.className = 'word';

                    for (const ch of word) {
                        const span = document.createElement('span');
                        span.className = 'letter';
                        span.textContent = ch;
                        wordSpan.appendChild(span);
                    }

                    p.appendChild(wordSpan);

                    if (wordIdx < words.length - 1) {
                        p.appendChild(document.createTextNode(' '));
                    }
                });

                if (lineIdx < lines.length - 1) {
                    p.appendChild(document.createElement('br'));
                }
            });

            if (idx === 0) {
                p.appendChild(makeArrow(true));
            }

            poemText.appendChild(p);
        });

        updateDots();
    }

    function showNextVerse() {
        if (step >= verses.length || busy) return;

        busy = true;
        clearArrow();

        const blocks = poemText.querySelectorAll('.verse-block');
        const currentBlock = blocks[step];
        const letters = currentBlock.querySelectorAll('.letter');
        const speed = 25;
        const nextStep = step + 1;

        letters.forEach((span, idx) => {
            setTimeout(() => {
                span.classList.add('show');

                if (idx === letters.length - 1) {
                    busy = false;
                    if (nextStep < verses.length) {
                        currentBlock.appendChild(makeArrow(false));
                    }
                }
            }, idx * speed);
        });

        step = nextStep;
        updateDots();
    }

    poemBox.addEventListener('click', showNextVerse);
    setupPoem();

    return poemBox;
}

async function createModal(day) {
    let content = adventContent[day];
    if (!content) return;

    let container = document.getElementById('modal-container');

    let modal = document.createElement('div');
    modal.classList.add('modal');

    let modalContent = document.createElement('div');
    modalContent.classList.add('modal-content');

    let title = document.createElement('h2');
    title.innerText = "Day " + day + ": " + content.username;
    title.classList.add('modal-title');

    modalContent.appendChild(title);

    for (const item of content.media) {
        let media;

        if (item.type === 'text' || item.type === 'poem') {
            let response = await fetch(item.src);

            if (!response.ok) {
                throw new Error('Failed to load text file');
            }

            const rawText = await response.text();

            if (item.type === 'poem') {
                const parsedPoem = parsePoemText(rawText, content.username);
                media = createPoemElement(parsedPoem);
            } else {
                media = document.createElement('div');
                media.classList.add('additional-message-container');

                const readButton = document.createElement('button');
                readButton.type = 'button';
                readButton.className = 'btn show-original-btn';
                readButton.textContent = 'Read Additional Message';

                readButton.addEventListener('click', () => {
                    createAdditionalMessage(item.src, readButton);
                });

                media.appendChild(readButton);
            }
        }

        if (item.type === 'image') {
            const imageWrapper = document.createElement('div');
            imageWrapper.className = 'modal-image-wrapper';

            const img = document.createElement('img');
            img.src = item.src;

            const originalBtn = document.createElement('button');
            originalBtn.type = 'button';
            originalBtn.className = 'btn show-original-btn';
            originalBtn.textContent = 'Show Original Image';
            originalBtn.addEventListener('click', () => openOriginalImageOverlay(item.src));

            imageWrapper.append(img, originalBtn);
            media = imageWrapper;
        }

        if (item.type === 'video') {
            media = document.createElement('video');
            media.controls = true;
            media.volume = 0.2;
            media.src = item.src;
        }

        if (item.type === 'audio') {
            media = document.createElement('audio');
            media.controls = true;
            media.volume = 0.2;
            media.src = item.src;
        }

        if (item.type === 'iframe') {
            const placeholder = document.createElement('div');
            placeholder.className = 'iframe-play-placeholder';

            const playBtn = document.createElement('button');
            playBtn.type = 'button';
            playBtn.className = 'btn';
            playBtn.innerHTML = '▶ Play';
            playBtn.addEventListener('click', () => openIframeOverlay(item.src));

            placeholder.appendChild(playBtn);
            media = placeholder;
        }

        if (item.type === 'iframe-video') {
            const iframe = document.createElement('iframe');
            iframe.width = 560;
            iframe.height = 315;
            iframe.src = `https://www.youtube.com/embed/${item.src}`;
            iframe.frameBorder = 0;
            media = iframe;
        }

        if (item.type === 'fugi') {
            const fugiWrapper = document.createElement('div');
            fugiWrapper.className = 'modal-image-wrapper';

            const states = item.states || [];
            let currentIndex = 0;
            let isSpeaking = false;
            let autoSimInterval = null;
            let frameAnimInterval = null;
            let frameStep = 0;

            const stage = document.createElement('div');
            stage.style.display = 'flex';
            stage.style.justifyContent = 'center';
            stage.style.alignItems = 'center';
            stage.style.transition = 'transform 0.12s ease, filter 0.15s ease';

            const imgCache = new Map();
            const getOrCreateImg = (src) => {
                if (!imgCache.has(src)) {
                    const img = document.createElement('img');
                    img.src = src;
                    img.style.display = 'none';
                    stage.appendChild(img);
                    imgCache.set(src, img);
                }
                return imgCache.get(src);
            };

            states.forEach(s => {
                const inactiveList = Array.isArray(s.inactive) ? s.inactive : [s.inactive];
                const speakingList = Array.isArray(s.speaking) ? s.speaking : [s.speaking];
                [...inactiveList, ...speakingList].forEach(src => {
                    if (src) getOrCreateImg(src);
                });
            });

            let activeImg = null;
            const showSrc = (src) => {
                const nextImg = getOrCreateImg(src);
                if (activeImg === nextImg) return;
                if (activeImg) activeImg.style.display = 'none';
                nextImg.style.display = 'block';
                activeImg = nextImg;
            };

            const statusLabel = document.createElement('div');
            statusLabel.style.fontSize = '0.9rem';
            statusLabel.style.margin = '6px 0';

            function renderFrame() {
                const current = states[currentIndex];
                if (!current) return;

                const list = isSpeaking
                    ? (Array.isArray(current.speaking) ? current.speaking : [current.speaking])
                    : (Array.isArray(current.inactive) ? current.inactive : [current.inactive]);

                const src = list[frameStep % list.length];
                showSrc(src);
            }

            function updateFugiDisplay() {
                const current = states[currentIndex];
                if (!current) return;

                frameStep = 0;
                clearInterval(frameAnimInterval);

                stage.style.transform = isSpeaking ? 'translateY(-6px)' : 'translateY(0)';
                stage.style.filter = isSpeaking ? 'brightness(1)' : 'brightness(0.75)';
                statusLabel.textContent = `${current.name || 'State ' + (currentIndex + 1)} — ${isSpeaking ? 'Speaking' : 'Inactive'}`;

                renderFrame();

                const list = isSpeaking
                    ? (Array.isArray(current.speaking) ? current.speaking : [current.speaking])
                    : (Array.isArray(current.inactive) ? current.inactive : [current.inactive]);

                if (list.length > 1) {
                    frameAnimInterval = setInterval(() => {
                        frameStep++;
                        renderFrame();
                    }, current.frameMs || 120);
                }
            }

            const controls = document.createElement('div');
            controls.style.display = 'flex';
            controls.style.flexWrap = 'wrap';
            controls.style.gap = '8px';
            controls.style.justifyContent = 'center';
            controls.style.marginTop = '8px';

            const speakBtn = document.createElement('button');
            speakBtn.type = 'button';
            speakBtn.className = 'btn';
            speakBtn.textContent = 'Hold to Speak';
            speakBtn.addEventListener('pointerdown', () => {
                isSpeaking = true;
                updateFugiDisplay();
            });
            const stopSpeaking = () => {
                if (!isSpeaking || autoSimInterval) return;
                isSpeaking = false;
                updateFugiDisplay();
            };
            speakBtn.addEventListener('pointerup', stopSpeaking);
            speakBtn.addEventListener('pointerleave', stopSpeaking);

            const autoBtn = document.createElement('button');
            autoBtn.type = 'button';
            autoBtn.className = 'btn';
            autoBtn.textContent = 'Simulate Talking: Off';
            autoBtn.addEventListener('click', () => {
                if (autoSimInterval) {
                    clearInterval(autoSimInterval);
                    autoSimInterval = null;
                    isSpeaking = false;
                    autoBtn.textContent = 'Simulate Talking: Off';
                    updateFugiDisplay();
                } else {
                    autoBtn.textContent = 'Simulate Talking: On';
                    autoSimInterval = setInterval(() => {
                        isSpeaking = !isSpeaking;
                        updateFugiDisplay();
                    }, 900);
                }
            });

            controls.append(speakBtn, autoBtn);

            if (states.length > 1) {
                const switchBtn = document.createElement('button');
                switchBtn.type = 'button';
                switchBtn.className = 'btn';
                switchBtn.textContent = 'Switch Mode';
                switchBtn.addEventListener('click', () => {
                    currentIndex = (currentIndex + 1) % states.length;
                    updateFugiDisplay();
                });
                controls.appendChild(switchBtn);
            }

            if (item.downloadZip) {
                const downloadBtn = document.createElement('a');
                downloadBtn.className = 'btn';
                downloadBtn.href = item.downloadZip;
                downloadBtn.download = item.downloadZip.split('/').pop();
                downloadBtn.textContent = 'Download All (.zip)';
                controls.appendChild(downloadBtn);
            }

            fugiWrapper.cleanup = () => {
                clearInterval(autoSimInterval);
                clearInterval(frameAnimInterval);
            };

            updateFugiDisplay();
            fugiWrapper.append(stage, statusLabel, controls);
            media = fugiWrapper;
        }

        if (media) {
            modalContent.appendChild(media);
        }
    }

    await Promise.all(
        Array.from(modalContent.querySelectorAll('img, video')).map(media => {
            if (media.tagName === 'IMG') {
                return new Promise(resolve => {
                    if (media.complete) return resolve();

                    media.onload = resolve;
                    media.onerror = resolve;
                });
            }

            return new Promise(resolve => {
                if (media.readyState >= 1) return resolve();

                media.addEventListener('loadedmetadata', resolve, { once: true });
                media.addEventListener('error', resolve, { once: true });
                media.load();
            });
        })
    );

    modal.appendChild(modalContent);

    let closeButton = document.createElement('button');
    // closeButton.innerText = 'x';
    closeButton.classList.add('modal-close');
    closeButton.addEventListener('click', closeModal);

    modal.appendChild(closeButton);

    container.innerHTML = '';
    container.appendChild(modal);
    container.style.display = 'flex';
}

async function createAdditionalMessage(src, button) {
    const response = await fetch(src);

    if (!response.ok) {
        throw new Error('Failed to load additional message');
    }

    const rawText = await response.text();

    const message = document.createElement('div');
    message.className = 'modal-text additional-message';
    message.textContent = rawText;

    button.parentElement.appendChild(message);
    button.disabled = true;
}

function openIframeOverlay(src) {
    document.body.style.overflow = 'hidden';

    const fsOverlay = document.createElement('div');
    fsOverlay.className = 'iframe-fullscreen-overlay';

    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'iframe-fullscreen-close';
    exitBtn.innerHTML = '✕';
    exitBtn.setAttribute('aria-label', 'Close');

    const rotateWarning = document.createElement('div');
    rotateWarning.className = 'rotate-device-warning';
    rotateWarning.innerHTML = `
        <div class="rotate-icon">📱↻</div>
        <p>Please rotate your phone to landscape mode to play.</p>
    `;

    const activeIframe = document.createElement('iframe');
    activeIframe.src = src;
    activeIframe.allow = 'autoplay; gamepad';

    fsOverlay.append(exitBtn, rotateWarning, activeIframe);
    document.body.appendChild(fsOverlay);

    const closeOverlay = () => {
        activeIframe.src = 'about:blank';
        fsOverlay.remove();
        document.body.style.overflow = '';
        document.removeEventListener('keydown', onKeyDown);
    };

    const onKeyDown = (e) => {
        if (e.key === 'Escape') closeOverlay();
    };

    exitBtn.addEventListener('click', closeOverlay);
    document.addEventListener('keydown', onKeyDown);
}

function openOriginalImageOverlay(src) {
    document.body.style.overflow = 'hidden';

    const overlay = document.createElement('div');
    overlay.className = 'image-fullscreen-overlay';

    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'iframe-fullscreen-close';
    exitBtn.innerHTML = '✕';
    exitBtn.setAttribute('aria-label', 'Close');

    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'image-fullscreen-scroll';

    const fullImg = document.createElement('img');
    fullImg.src = src;

    scrollContainer.appendChild(fullImg);
    overlay.append(exitBtn, scrollContainer);
    document.body.appendChild(overlay);

    const closeOverlay = () => {
        overlay.remove();
        document.body.style.overflow = '';
        document.removeEventListener('keydown', onKeyDown);
    };

    const onKeyDown = (e) => {
        if (e.key === 'Escape') closeOverlay();
    };

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay || e.target === scrollContainer) {
            closeOverlay();
        }
    });

    exitBtn.addEventListener('click', closeOverlay);
    document.addEventListener('keydown', onKeyDown);
}

function closeModal() {
    let container = document.getElementById('modal-container');
    document.querySelector('.iframe-fullscreen-overlay')?.remove();
    document.querySelector('.image-fullscreen-overlay')?.remove();
    document.body.style.overflow = '';

    container.querySelectorAll('video, audio').forEach(media => {
        media.pause();
        media.src = '';
    });

    container.style.display = 'none';
    container.innerHTML = '';
}

async function start() {
    await loadContent();
    preloadAllAssets();
    init();
}

for (let i = 0; i < flakeCount; i++) {
  const flake = document.createElement('div');
  flake.classList.add('snowflake');

  const size = Math.random() * 10 + 2 + 'px';
  const left = Math.random() * 100 + 'vw';
  const duration = Math.random() * 5 + 5 + 's';
  const delay = Math.random() * -10 + 's';
  const drift = (Math.random() - 0.5) * 100 + 'px';

  flake.style.width = size;
  flake.style.height = size;
  flake.style.left = left;
  flake.style.animationDuration = duration;
  flake.style.animationDelay = delay;
  flake.style.opacity = Math.random() * 0.6 + 0.3;
  flake.style.setProperty('--drift', drift);

  container.appendChild(flake);
}

document.getElementById('reset-calendar')?.addEventListener('click', () => {
    if (!confirm('Reset all opened calendar days?')) return;

    openedDays.clear();
    localStorage.removeItem(openedDaysStorageKey);

    document.querySelectorAll('.calendar_square.unlocked').forEach((square) => {
        square.classList.remove('completed');
        square.classList.add('rotating-border');
    });
});

start();

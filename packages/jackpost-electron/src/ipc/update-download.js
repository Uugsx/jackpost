const fs = require('fs');
const fsPromises = require('fs/promises');
const { pipeline, Transform } = require('stream');

const CONNECT_TIMEOUT_MS = 20000;
const STALL_TIMEOUT_MS = 60000;
const MAX_FAILED_ATTEMPTS = 5;

const sizeOf = async (filePath) => {
  try {
    return (await fsPromises.stat(filePath)).size;
  } catch {
    return 0;
  }
};

// Один проход: продолжает с уже скачанного байта, если сервер поддерживает Range
const downloadOnce = async ({ fetch, url, partPath, onProgress, stallTimeoutMs }) => {
  const offset = await sizeOf(partPath);
  const response = await fetch(url, {
    timeout: CONNECT_TIMEOUT_MS,
    headers: offset ? { Range: `bytes=${offset}-` } : {}
  });

  // Диапазон за концом файла: частичный файл уже полный или испорчен, проверит контрольная сумма
  if (offset && response.status === 416) return;
  if (!response.ok) {
    throw new Error(`Download failed with ${response.status}`);
  }

  const resumed = response.status === 206;
  let received = resumed ? offset : 0;
  const length = Number(response.headers.get('content-length')) || 0;
  const total = length ? received + length : 0;

  let stallTimer;
  const armStallTimer = () => {
    clearTimeout(stallTimer);
    stallTimer = setTimeout(() => response.body.destroy(new Error('Download stalled')), stallTimeoutMs);
  };

  const counter = new Transform({
    transform(chunk, encoding, callback) {
      armStallTimer();
      received += chunk.length;
      if (total) onProgress(Math.floor((received / total) * 100));
      callback(null, chunk);
    }
  });

  armStallTimer();
  try {
    await new Promise((resolve, reject) => {
      pipeline(response.body, counter, fs.createWriteStream(partPath, { flags: resumed ? 'a' : 'w' }), (error) =>
        error ? reject(error) : resolve()
      );
    });
  } finally {
    clearTimeout(stallTimer);
  }

  if (total && received < total) {
    throw new Error('Download interrupted');
  }
};

// Обрывы переживаются докачкой; счётчик неудач сбрасывается, пока файл растёт
const downloadWithResume = async ({ fetch, url, partPath, onProgress = () => {}, stallTimeoutMs = STALL_TIMEOUT_MS }) => {
  let failures = 0;
  for (;;) {
    const before = await sizeOf(partPath);
    try {
      return await downloadOnce({ fetch, url, partPath, onProgress, stallTimeoutMs });
    } catch (error) {
      failures = (await sizeOf(partPath)) > before ? 1 : failures + 1;
      if (failures >= MAX_FAILED_ATTEMPTS) throw error;
    }
  }
};

module.exports = { downloadWithResume };

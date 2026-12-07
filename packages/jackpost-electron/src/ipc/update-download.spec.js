/**
 * @jest-environment node
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Readable } = require('stream');
const { downloadWithResume } = require('./update-download');

const response = (status, chunks, length, fail) => ({
  status,
  ok: status < 300,
  headers: { get: () => String(length) },
  body: Readable.from(
    (async function* () {
      for (const chunk of chunks) yield Buffer.from(chunk);
      if (!fail) return;
      // обрыв после того, как данные успели записаться на диск
      await new Promise((resolve) => setTimeout(resolve, 50));
      throw new Error('socket hang up');
    })()
  )
});

describe('downloadWithResume', () => {
  let partPath;
  beforeEach(() => {
    partPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'jp-dl-')), 'file.part');
  });

  it('докачивает после обрыва с нужного байта и сообщает проценты', async () => {
    const fetch = jest.fn()
      .mockResolvedValueOnce(response(200, ['abcd'], 8, true))
      .mockImplementationOnce(async () => response(206, ['efgh'], 4));
    const percents = [];
    await downloadWithResume({ fetch, url: 'u', partPath, onProgress: (value) => percents.push(value) });
    const offset = fetch.mock.calls[1][1].headers.Range;
    expect(offset).toBe('bytes=4-');
    expect(fs.readFileSync(partPath, 'utf8')).toBe('abcdefgh');
    expect(percents.at(-1)).toBe(100);
  });

  it('начинает заново, если сервер не поддержал Range', async () => {
    fs.writeFileSync(partPath, 'xx');
    const fetch = jest.fn().mockResolvedValue(response(200, ['abcd'], 4));
    await downloadWithResume({ fetch, url: 'u', partPath });
    expect(fs.readFileSync(partPath, 'utf8')).toBe('abcd');
  });

  it('сдаётся после пяти неудач без прогресса', async () => {
    const fetch = jest.fn().mockRejectedValue(new Error('no network'));
    await expect(downloadWithResume({ fetch, url: 'u', partPath })).rejects.toThrow('no network');
    expect(fetch).toHaveBeenCalledTimes(5);
  });
});

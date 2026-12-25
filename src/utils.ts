import DeferredPromise from "./DeferredPromise.js";

/*
 * Types:
 *   Filename
 *   File
 *
 * Functions:
 *   asyncLoadFile
 *   preloadFiles
 *   defer
 */
export interface Filename {
  serverFilename: string;
  virtualFilename: string;
}

export interface File {
  filename: string;
  data: ArrayBuffer;
}

function readAsync(url: string, onload: (buffer: ArrayBuffer) => void, onerror: () => void): void {
  const xhr = new XMLHttpRequest();
  xhr.open("GET", url, true);
  xhr.responseType = "arraybuffer";
  xhr.onload = () => {
    if (xhr.status == 200 || (xhr.status == 0 && xhr.response)) {
      onload(xhr.response);
    } else {
      onerror();
    }
  };
  xhr.onerror = onerror;
  xhr.send(null);
}

export function asyncLoadFile(
  url: string,
  onload: (buffer: ArrayBuffer) => void,
  onerror: () => void,
): void {
  readAsync(
    url,
    (arrayBuffer: ArrayBuffer) => {
      // TODO: do we need Uint8Array here?
      onload(/*new Uint8Array(*/arrayBuffer/*)*/); // Kingcheetah changed this and has no idea if this will cause unintended behavior/errors, but it got rid of the transpiler error.
    },
    () => {
      if (onerror) {
        onerror();
      } else {
        throw new Error(`Loading data file ${url} failed.`);
      }
    },
  );
}

export async function preloadFiles(filenamesToPreload: Filename[]): Promise<File[]> {
  const promises = filenamesToPreload.map(
    (filenameToPreload) =>
      new Promise<File>((resolve, _reject) => {
        asyncLoadFile(
          filenameToPreload.serverFilename,
          (byteArray) => {
            resolve({
              filename: filenameToPreload.virtualFilename,
              data: byteArray,
            });
          },
          () => {
            console.error(`Error fetching file: ${filenameToPreload.serverFilename}`);
          },
        );
      }),
  );
  return await Promise.all(promises);
}

export async function loadWasm(whereIsChuck: string): Promise<ArrayBuffer> {
  /*return new Promise((resolve, reject) => {
    asyncLoadFile(whereIsChuck + "webchuck.wasm", resolve, reject);
  });*/
  return import(whereIsChuck + "b64/webchuck-wasm.js").then(r =>
  {
	let bytes = Uint8Array.fromBase64(r.b64Data,
	{
		lastChunkHandling: "strict",
	});
	return bytes.buffer;
  })
}

const textFileExtensions: string[] = ["ck", "txt", "csv", "json", "xml", "html", "js"];
export function isPlaintextFile(filename: string): boolean {
  const ext: string = filename.split(".").pop()!;
  return textFileExtensions.includes(ext);
}

export const defer = () => new DeferredPromise();

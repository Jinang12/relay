const uploadAbortControllers = new Map<string, AbortController>();

export function registerUploadAbort(clientId: string, controller: AbortController): void {
  uploadAbortControllers.set(clientId, controller);
}

export function clearUploadAbort(clientId: string): void {
  uploadAbortControllers.delete(clientId);
}

export function abortPendingUpload(clientId: string): void {
  const controller = uploadAbortControllers.get(clientId);
  if (controller) {
    controller.abort();
    uploadAbortControllers.delete(clientId);
  }
}

export function abortAllPendingUploads(): void {
  for (const controller of uploadAbortControllers.values()) {
    controller.abort();
  }
  uploadAbortControllers.clear();
}

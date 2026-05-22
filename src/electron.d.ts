interface ElectronAPI {
  log: (level: string, message: string, context?: unknown) => Promise<void>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};

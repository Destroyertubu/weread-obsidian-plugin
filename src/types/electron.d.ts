interface Window {
  require: (module: string) => {
    shell: {
      openExternal(url: string): Promise<void>;
    };
  };
}

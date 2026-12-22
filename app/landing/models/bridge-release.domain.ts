export type BridgeOs = 'windows' | 'macos' | 'linux';
export type BridgeArch = 'x64' | 'arm64';
export type BridgeAssetKind = 'installer' | 'archive' | 'tarball';

export type BridgeAsset = {
  os: BridgeOs;
  arch: BridgeArch;
  kind: BridgeAssetKind;
  fileName: string;
  url: string;
};

export type BridgeRelease = {
  /** From GitHub. Otherwise it is the release written into the code, whose number may be out of date. */
  isLatest: boolean;
  version: string;
  tag: string;
  url: string;
  assets: BridgeAsset[];
};

/** What the visitor's browser says about the computer; `arch` is missing when the browser does not tell. */
export type BridgePlatform = { os: BridgeOs; arch?: BridgeArch };

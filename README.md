# Wong He Kai's portfolio

## Run the presentation on Windows

1. Download the **Windows x64 ZIP** from the [2 December 2026 release](https://github.com/whksoup/wheekai-portfolio/releases/tag/localhost-2026-12-02.1).
2. Right-click `portfolio-localhost-windows-x64.zip`, select **Extract All**, and open the extracted folder.
3. Double-click **Start Portfolio.bat**. Your default browser opens the introduction. Keep the terminal window open while presenting. Close it to stop the server.

The ZIP includes the published site and its Node.js runtime. Windows 10 or 11 x64 can run it offline after extraction. The console also prints the local homepage address. Embedded YouTube videos and links to external exhibitions need internet access.

The introduction leads through **In The Ether → Canning Climb → Horizon Hues → Spider**. Section 04 opens on the ArtScience Museum lobby drawing at **01 / 05**. [View the presentation online](https://wheekai-portfolio.vercel.app/present/intro/?slugs=intotheether-space,canningclimb,horizonhues,spider#intro-hello)

## Run from a Git checkout

```bat
git clone --branch codex/windows-localhost --single-branch https://github.com/whksoup/wheekai-portfolio.git
cd wheekai-portfolio
"Start Portfolio.bat"
```

On first launch, the batch file downloads the matching release, verifies its SHA-256 checksum, and caches it under `%LOCALAPPDATA%\WheekaiPortfolio`. Later launches use that copy. The server listens on this computer at port 3241 and chooses a free port if 3241 is in use.

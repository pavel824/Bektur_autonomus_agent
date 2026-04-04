# 🌐 Web Server Tool Documentation

## Overview

The `web_serve` tool allows the AI agent to:
- Serve files and directories via a local HTTP server
- Automatically open files in your default browser
- Handle any file type (music, documents, videos, etc.)
- Support paths with international characters (Cyrillic, Arabic, etc.)

## Usage

### Simple Usage - Open a File

```
You: Open the music file at /home/user/Music/song.mp3 in the browser
```

Agent will:
1. Start a local HTTP server on port 3333
2. Serve the file
3. Automatically open browser to `http://localhost:3333/song.mp3`
4. You can now play the music in the browser

### Open a Directory

```
You: Serve the projects folder and open in browser
```

Agent will:
1. Serve the entire directory
2. Show file listing in browser
3. Allow browsing and clicking files

### Specify Port

```
You: Open file at /path/to/file.mp3, use port 8888
```

## Supported File Types

- **Audio**: MP3, WAV, FLAC, OGG, AAC, M4A
- **Video**: MP4, WebM, Ogg, MOV, AVI
- **Documents**: PDF, DOCX, XLSX, TXT, MD
- **Images**: JPG, PNG, GIF, WebP, SVG
- **Web**: HTML, CSS, JS

## Features

✅ **Automatic Browser Opening** - Files open automatically in default browser

✅ **International Path Support** - Handles Cyrillic, Arabic, Chinese paths

✅ **Directory Serving** - Browse and access multiple files

✅ **Port Configuration** - Choose custom port if 3333 is in use

✅ **Persistent Servers** - Multiple files can be served simultaneously

✅ **Error Handling** - Graceful fallback with URL if browser can't open

## Examples

### Open Music File

```
You: /thinking on

You: I want to listen to a song. I have music in /home/sirius/Music/
Can you open one in the browser?

Agent:
🧠 Thinking Process:
  🤔 [REASONING] User wants to listen to music
     🔍 [ANALYSIS] Should use web_serve to serve file
        ✨ [DECISION] Using web_serve tool
           📋 [PLANNING] Preparing to serve music file

I'll serve your music file for you!

Browser opens to: http://localhost:3333/song.mp3
```

### Open Document

```
You: I have a PDF at /documents/report.pdf. Open it in browser.

Agent:
The PDF will be available at: http://localhost:3333/report.pdf

Browser: [Opens to PDF file, shows document]
```

### Browse Directory

```
You: Serve my projects directory so I can browse files

Agent:
Directory served at: http://localhost:3333

Browser: [Shows file listing with links]
```

## How It Works

1. **Path Resolution**: Converts relative/absolute paths correctly
2. **File Validation**: Checks file exists before serving
3. **Server Start**: Creates Express.js HTTP server
4. **Static Serving**: Configures express.static() middleware
5. **Browser Open**: Uses `open` package for cross-platform browser opening
6. **URL Generation**: Creates proper URL with port and filename

## Network Access

- **Local Only**: Servers only listen on `localhost`
- **Port**: Default 3333, configurable
- **URL**: `http://localhost:PORT/filename`

## Troubleshooting

### Browser doesn't open automatically
- You'll see the URL in the chat
- Copy and paste URL into your browser manually
- Check if port 3333 is available (use different port if needed)

### File not found error
- Check file path is correct
- Verify file exists
- Try absolute path instead of relative

### Port already in use
```
You: Open file at /path/file.mp3 on port 9999
```

### International characters in path
```
You: Open файл.mp3 (Cyrillic filename works fine!)
```

## Technical Details

### Dependencies
- `express`: HTTP server framework
- `open`: Cross-platform browser opening

### Performance
- Server starts in <100ms
- Files stream efficiently
- Supports large files

### Security
- Only serves specified file/directory
- Listens on localhost only
- No authentication required (local use only)

## Examples in Different Languages

### Russian
```
You: Откройте музыку из папки /home/sirius/Music в браузере
```

### Uzbek (Latin)
```
You: Brauzerda Music papkasidan qoshiqni ochib ber
```

### Arabic
```
You: افتح الملف الموسيقي في المتصفح
```

All paths with international characters are handled correctly!

## Limitations

- Only local browsing (localhost)
- No authentication/security (local use)
- Server doesn't persist after agent restart
- One file per port (multiple ports for multiple files)

## Integration with Other Tools

Works well with:
- **read** - First inspect file existence
- **bash** - List available files then serve them
- **web_read** - Read web content and serve locally
- **thinking** - Agent shows reasoning about file serving

## Future Enhancements

- [ ] Directory indexing with search
- [ ] Playlist support for music
- [ ] Video player controls
- [ ] Download buttons
- [ ] Share via network (not just localhost)
- [ ] Authentication
- [ ] HTTPS support

---

**Quick Start**: Just ask the agent to open a file in the browser! ✅

Example:
```
"Open my music file in browser"
"Show me the PDF in the browser"  
"Browse the downloads folder"
```

The agent will handle everything! 🚀

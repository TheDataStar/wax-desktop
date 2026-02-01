import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import "./App.css";

interface WaxEntry {
  path: string;
  mime_type: string;
  size: number;
}

function App() {
  const [archivePath, setArchivePath] = useState("");
  const [files, setFiles] = useState<WaxEntry[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedMime, setSelectedMime] = useState<string>("");

  async function selectFile() {
    try {
      const selected = await open({
        multiple: false,
        filters: [{
          name: 'WAX Archive',
          extensions: ['wax']
        }]
      });

      if (selected && !Array.isArray(selected)) {
        setArchivePath(selected);
        loadArchive(selected);
      }
    } catch (error) {
      console.error("Dialog failed:", error);
    }
  }

  async function loadArchive(path: string) {
    try {
      const result = await invoke<WaxEntry[]>("list_archive_files", { archivePath: path });
      setFiles(result);
      setPreviewUrl(null);
    } catch (error) {
      console.error(error);
      alert("Failed to load archive: " + error);
    }
  }

  async function openFile(filePath: string, mime: string) {
    try {
      const bytes = await invoke<number[]>("read_archive_file", { 
        archivePath, 
        filePath 
      });

      const u8arr = new Uint8Array(bytes);
      const blob = new Blob([u8arr], { type: mime });
      const url = URL.createObjectURL(blob);
      
      setPreviewUrl(url);
      setSelectedMime(mime);
    } catch (error) {
      alert("Error reading file: " + error);
    }
  }

  return (
    <div className="container">
      <div className="toolbar">
        <button onClick={selectFile} className="open-btn">
          📂 Open Archive...
        </button>
        <span className="path-display">
          {archivePath || "No file loaded"}
        </span>
      </div>

      <div className="workspace">
        <div className="sidebar">
          <div className="sidebar-header">CONTENTS</div>
          <ul>
            {files.map((file) => (
              <li key={file.path} onClick={() => openFile(file.path, file.mime_type)}>
                <span className="file-name">{file.path}</span>
                <span className="file-size">{(file.size / 1024).toFixed(1)} KB</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="preview">
          {!previewUrl && <div className="empty-state">Select a file to view</div>}
          
          {previewUrl && selectedMime.startsWith("image/") && (
            <img src={previewUrl} alt="Preview" />
          )}

          {previewUrl && (selectedMime.startsWith("text/") || selectedMime === "application/json") && (
            <iframe src={previewUrl} title="Text Preview" />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
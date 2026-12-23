import { useState } from "react";
import "./App.css";

function App() {
  const [username, setUsername] = useState("");
  const [files, setFiles] = useState([]);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [expiry, setExpiry] = useState("5");
  const [message, setMessage] = useState("");
  const [url, setUrl] = useState("");

  const uploadFiles = async () => {
    if (!username || files.length === 0) {
      setMessage("Enter username and select files.");
      return;
    }

    const formData = new FormData();
    formData.append("username", username);

    files.forEach(file => formData.append("files", file));

    try {
      const response = await fetch("http://localhost:3000/upload", {
        method: "POST",
        body: formData
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setUploadedFiles(data.files);
      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const generateUrl = async (filename) => {
    try {
      const response = await fetch("http://localhost:3000/presigned-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          filename,
          expiryMinutes: Number(expiry)
        })
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setUrl(data.url);
      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <div className="container">
      <h1>S3 File Management System</h1>
      <p>Upload and manage your files using Amazon S3.</p>

      <label>Username</label>
      <input
        value={username}
        onChange={e => setUsername(e.target.value)}
        placeholder="Enter username"
      />

      <label>Select Files (Maximum 5)</label>
      <input
        type="file"
        multiple
        onChange={e => setFiles(Array.from(e.target.files).slice(0, 5))}
      />

      <button onClick={uploadFiles}>Upload Files</button>

      <p>{message}</p>

      <h2>Uploaded Files</h2>

      {uploadedFiles.map((file, index) => {
        const filename = file.split("/").pop();

        return (
          <div key={index} className="file">
            <span>{filename}</span>
            <button onClick={() => generateUrl(filename)}>
              Generate URL
            </button>
          </div>
        );
      })}

      <label>URL Expiry Duration</label>
      <select value={expiry} onChange={e => setExpiry(e.target.value)}>
        <option value="1">1 Minute</option>
        <option value="5">5 Minutes</option>
        <option value="10">10 Minutes</option>
        <option value="30">30 Minutes</option>
      </select>

      {url && (
        <div>
          <h3>Generated Pre-Signed URL</h3>
          <input readOnly value={url} />
          <button onClick={() => navigator.clipboard.writeText(url)}>
            Copy URL
          </button>
          <a href={url} target="_blank" rel="noreferrer">
            Open File
          </a>
        </div>
      )}
    </div>
  );
}

export default App;
' Starts the Design Archive server with no console window.
' Output goes to data\server.log. Run by the Startup shortcut (install.ps1).
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName)))
If Not fso.FolderExists(root & "\data") Then fso.CreateFolder(root & "\data")
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = root
sh.Run "cmd /c node server\main.ts >> data\server.log 2>&1", 0, False

# Collab-On-Canvas

A real-time, room-based collaborative whiteboard application built with Node.js, Socket.IO, and the HTML5 Canvas API. This app allows users to draw alone in "Solo Mode" or create and join private rooms to draw with others in real-time.

(Feel free to replace this with your own screenshot!)

## Core Features

Real-time Collaboration: All drawings are broadcast in real-time to other users in the same room using Socket.IO.

Private Rooms: Users can create a new session (which generates a unique Room ID) or join an existing session using an ID.

Solo Mode: By default, users are in "Solo Mode" for private drawing. No drawing data is sent to the server until they join a room.

## Drawing Tools

Color Palette: A multi-color selection for your brush.

Brush Size: A slider to dynamically change the width of the brush.

Eraser: A dedicated eraser tool (which functions as a "white" brush).

## Canvas Controls

Save Drawing: Download the current canvas drawing as a .jpg or .png file.

Clear Canvas: A button to clear the entire canvas.

## User Experience

A clean, responsive, modal-based UI for creating/joining rooms.

An active "Leave" button that only enables when in a room.

Helpful hover tooltips for all toolbar icons.

Custom favicon for a professional look.

## Tech Stack

### Frontend

HTML5 (Utilizing the <canvas> element)

CSS3 (Modern styling for the toolbar, modal, and responsive layout)

JavaScript (ES6+) (Handling all DOM manipulation, drawing logic, and event handling)

### Backend

Node.js

Express.js (To serve the static frontend files)

### Real-time Communication

Socket.IO (For WebSocket-based room management and broadcasting drawing data)

## How to Use

1. Solo Drawing

Open the app. You are in "Solo Mode" by default.

Use the toolbar to select colors, change brush size, draw, and erase. Your work is 100% private.

2. Starting a Collaboration (as Host)

Click the "Add People" (+) button.

In the pop-up modal, click the "Create" button.

A unique Room ID will be generated and shown to you (in an alert).

Copy and share this ID with your collaborator.

You are now in the room, and the "Leave" button is active.

3. Joining a Collaboration (as Guest)

Open the app and click the "Add People" (+) button.

Get the Room ID from your collaborator.

Paste the ID into the input box and click "Join".

You will be placed in the same room as the host, and all drawings will be synced.

4. Leaving a Room

Click the "Leave" button to disconnect from the room and return to "Solo Mode".

## How to Run Locally

To run this project on your local machine:

Clone the repository:



Navigate to the directory:

cd Collab-whiteboard

Install backend dependencies:

You will need Node.js (which includes npm) installed.

Run npm install to install all dependencies from package.json.

npm install

Start the server:

node server.js

(Your terminal should log: server started on port 8080)

Open the app:

Open your web browser and go to:

http://localhost:8080

Test Collaboration:

Open a second browser window (or an incognito window) and go to the same http://localhost:8080 address.

Use the modal to create a room in one window and join it from the other.

## Author

Kashak Nonia

GitHub: @Kashak2004


## live link

https://collab-whiteboard-ysad.onrender.com
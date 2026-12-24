# Paper reel: free skill for Claude Code
Full guide: https://build-withsayantan.vercel.app/demos/guide/

**Install (Mac or Linux):**
```bash
git clone https://github.com/sayantann11/Ig
mkdir -p ~/.claude/skills && cp -r Ig/paper-reel ~/.claude/skills/
```
On Windows, copy the `paper-reel` folder into `.claude\skills` in your user folder.
Then open Claude Code and type: `/paper-reel make a reel about ...`

**Try the paper effect by itself** (needs Python and ffmpeg):
```bash
pip install numpy opencv-python
python starter.py picture.png "BIG WORD" out.mp4
```
The picture must be a PNG with a clear background. With no picture (`python starter.py`) it draws a paper star.

The website in the reel: the `tipback` folder of this repo. Free to use for your own work.

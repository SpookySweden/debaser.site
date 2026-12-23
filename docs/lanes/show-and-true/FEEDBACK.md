# FEEDBACK (coordinator)

# 08:47Z, a trap: `.gitignore` leaves out everything NEW under Temp/
Files of yours under Temp/ (a check's helpers, tools, plants) reach the branch only with `git add -f`. Another lane's check couldn't run anywhere but on its own machine for that. Before READY: a fresh clone of your pushed branch, and your checks run THERE.

# 08:55Z, a second trap: a build with your switch OFF proves nothing about your code
The packer throws switched-off code away. Another lane's build broke only with its switch ON: `[a.x, a.y] = [x, y]` on a memory written nowhere else came out as `[null,-1]=[c,b]`. Before READY: one `npm run build` and a start with your switch ON (then off again for the last commit), and say so in the report.

# FEEDBACK for PAPER FAST (coordinator)
# 07:35Z: the laptop's own times for c7672520
The ground alone, DETAIL HIGH, ms a picture: middle / one in twenty is slower. The aim stays: 2 over the readable one, in every line.

| Place | dot | main's ground | readable | paper |
|---|---|---|---|---|
| orbit 2.2 | 4 | 4.0/5.5 | 4.6/6.3 | 9.9/13.4 |
| orbit 2.2 | 5 | 2.8/4.1 | 3.7/5.2 | 6.8/9.7 |
| 1.05 | 4 | 7.2/10.2 | 7.5/10.6 | 14.5/18.9 |
| 1.05 | 5 | 4.9/6.6 | 6.0/7.7 | 11.1/14.6 |
| low, green | 4 | 9.5/13.7 | 7.9/10.0 | 15.3/20.7 |
| low, green | 5 | 6.3/8.8 | 6.8/9.2 | 11.9/15.3 |
| low, sand | 4 | 9.4/13.7 | 8.2/11.9 | 14.1/20.3 |
| slow drag, green | 4 | 10.5/14.1 | 10.8/15.4 | 17.6/25.9 |
| slow drag, green | 5 | 9.3/12.6 | 10.4/14.1 | 14.0/19.4 |
| coming down, green | 4 | 7.5/19.4 | 9.1/23.6 | 15.2/29.7 |
| coming down, green | 5 | 6.8/9.6 | 7.8/11.5 | 11.7/15.3 |

It costs as much from orbit as low down: begin with what every view pays.
**And a tidy that must be in:** `ground-looks.ts` and `ground-style.ts` (about 1,500 lines, the bench) lie in the site's own code, so every visitor would load them. Out of `app/`: what paper needs goes into paper's own files, the rest into `Temp/`. Measure the page's download before and after.
Paper lands on main only with your branch, so there is no older version to keep in step with.

# 08:47Z, a trap: `.gitignore` leaves out everything NEW under Temp/
Files of yours under Temp/ (a check's helpers, tools, plants) reach the branch only with `git add -f`. Another lane's check couldn't run anywhere but on its own machine for that. Before READY: a fresh clone of your pushed branch, and your checks run THERE.

# 08:55Z, a second trap: a build with your switch OFF proves nothing about your code
The packer throws switched-off code away. Another lane's build broke only with its switch ON: `[a.x, a.y] = [x, y]` on a memory written nowhere else came out as `[null,-1]=[c,b]`. Before READY: one `npm run build` and a start with your switch ON (then off again for the last commit), and say so in the report.

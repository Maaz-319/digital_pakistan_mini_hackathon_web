# Digital Pakistan Mini Hackathon: Web

Welcome! Fork this repo, build inside your own folder, and open a pull request (PR). That is your submission.

**Deadline: December 24, 11:00 AM sharp. No late submissions.**

## How to submit

### 1. Fork this repo
One team member clicks **Fork** at the top of this page. Then add your teammate in your fork: **Settings > Collaborators > Add people**.

### 2. Make your folder
Copy the folder `submissions/_template`. Rename the copy with your team name and project name:

```
submissions/coders-green-lahore
```

- `coders` is the team name
- `green-lahore` is the project name
- Use small letters, numbers and hyphens (-) only. No spaces.

If your team name has two words, like "The Coders", write `the-coders-green-lahore`.

### 3. Build your project
Put your code in the `app` folder. Your folder should look like this:

```
submissions/coders-green-lahore/
  submission.yml   <- your project details
  README.md        <- your one-page summary
  app/             <- your code
```

Change files **only inside your own folder**.

### 4. Live link (if you have one)
You can put your project online with free hosting, such as Vercel or Netlify. When it asks for the root or base directory, choose your `app` folder. Then add the link to `submission.yml`.

No live link? Leave `live_url` empty, and explain in your README how to run your project.

### 5. Open your pull request
Open a PR from your fork to the `main` branch of this repo. Use your folder name as the title.

You can open it early, even if your project is not finished. Every time you push, the PR updates by itself. You can keep pushing until the deadline.

### 6. Look at the check
A check runs on your PR. Green means your files are in order. Red means something needs fixing: click **Details** to see what. The check does not give marks.

## Before the deadline

- [ ] My PR is open and the check is green
- [ ] My README explains how to run and test my project
- [ ] If I have a live link, it opens on a phone, in a private window
- [ ] `submission.yml` lists only features that work
- [ ] `README.md` is filled in
- [ ] No real passwords, API keys, phone numbers or CNIC numbers in my files. A demo login for judges is allowed

At 11:00 AM we save the last version in your PR and close the PR. We judge that version. A closed PR is normal. It does not mean you are rejected. Please do not change your live site after that.

## Common problems

| Problem | Fix |
| --- | --- |
| The check says I changed files outside my folder | Undo those changes. Only touch your own folder |
| The check says `node_modules` is included | Delete it from Git: `git rm -r --cached <path to node_modules>`, then commit and push |
| The check says a folder has its own Git inside | Your code was not uploaded. Delete the hidden `.git` folder inside that folder (not the one in the main folder of the repo). Then run the commands that the check shows |
| The check says my folder name is wrong | Start it with the same team name as in `submission.yml`, in small letters |
| The check is waiting for approval | An organizer has to approve it. Tell the help desk |
| My live site shows an error page | Check that the root directory is your `app` folder |

Still stuck? Ask the help desk before the deadline, not after.

---
id: github-actions-docker-deploy
language: en
title: "Stop Deploying Docker by Hand — Automate It with GitHub Actions"
excerpt: "How I automated the repeated docker build → tag → push loop in a monorepo with a GitHub Actions workflow: paths filters, workflow_dispatch, GitHub Secrets, and a tagging strategy, step by step."
category: Engineering
tags:
  - GitHub Actions
  - Docker
  - CI/CD
  - Automation
  - Monorepo
date: "2025-03-30"
readTime: "7 min read"
imageUrl: ""
ogImage: "/images/posts/github-actions-docker-deploy/01-github-actions.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds:
  - nestjs-proxy-request-aborted
---

> **Note:** This post was originally published in Korean on 2025-03-30 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/64](https://nami-socket.tistory.com/64)

![GitHub Actions logo](/images/posts/github-actions-docker-deploy/01-github-actions.png)

While migrating an existing Express-based project to NestJS, I was reorganizing our services into a monorepo. With the service split across several containers, I had to repeat the same docker build → tag → push cycle by hand every time. Running back and forth between folders to deploy manually felt terribly inefficient. I had actually wanted to automate it earlier, but held off because I assumed there would be a learning curve. Then I found a case that automated the process with GitHub Actions, and after testing it myself, it was far simpler to apply than I expected.

The result is much more comfortable than before. I'm writing this in the hope that it helps developers with similar frustrations.

---

## GitHub Actions Workflow

First, GitHub Actions offers Docker image configs you can customize. But I did it by hand.

All I needed was building and pushing an image, so I wrote the workflow myself.

Let's look at the whole file first, then take it apart piece by piece.

![Actions tab of the GitHub repository](/images/posts/github-actions-docker-deploy/02-repository-actions-tab.png)

*The Actions tab in the repository*

![GitHub Actions starter templates](/images/posts/github-actions-docker-deploy/03-workflow-templates.png)

*The templates provided by default*

![Docker workflow search results in GitHub Actions](/images/posts/github-actions-docker-deploy/04-docker-workflow-search.png)

*Searching for docker shows the Docker Publish config that GitHub Actions provides.*

I clicked **set up a workflow yourself →** at the top and registered the workflow manually. You could also press Configure and delete everything you don't need.

![The docker-publish.yml template editor](/images/posts/github-actions-docker-deploy/05-docker-publish-yml.png)

*Selecting the Publish config file brings up this file.*

## The workflow code I applied

```yaml
# .github/workflows/nami-docker.yml

name: Build and Push Nami Docker Image

on:
  push:
    branches:
      - main
    paths:
      - 'apps/nami/**'
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v2

      - name: Log in to DockerHub
        uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}

      - name: Set Docker Image Tag
        id: tag
        run: echo "value=$(date +%Y%m%d)-${GITHUB_SHA::7}" >> $GITHUB_OUTPUT

      - name: Create .env file
        run: echo "${{ secrets.NAMI_ENV }}" > apps/nami/.env

      - name: Build and Push Nami Image
        uses: docker/build-push-action@v5
        with:
          context: .
          file: apps/nami/Dockerfile
          push: true
          tags: yourdockerid/nami:${{ steps.tag.outputs.value }}
```

You can copy and paste it, but it needs configuration, so I recommend taking it apart step by step first (you'll need to set up secrets too).

## Taking it apart 📚

Using the `nami-docker.yml` file we just made, let's go through what each part does and why it is needed.

### on — when the workflow runs

```yaml
on:
  push:
    branches:
      - main
    paths:
      - 'apps/nami/**'
  workflow_dispatch:
```

**push:** The workflow runs only when something inside the apps/nami folder changes on the main branch.

**paths:** It reacts only to changes in a specific service, not the entire project.

In more detail, it restricts workflow runs to changes in files under the specified path. For example, a change in `apps/base/` or `libs/` does not trigger this workflow; only edits to code, config, or the Dockerfile inside `apps/nami/` trigger it.

In a monorepo, this setting is especially efficient when you build automation per service. Services that didn't change are left completely alone, so build and deploy time drops and no resources are wasted.

💭 This is so, so convenient. I used to hop between folders deploying each service by hand... Now, with paths configured, only the service I want gets deployed automatically. I was moved all by myself... I wondered why I hadn't applied this sooner.

**workflow_dispatch:** Adding this setting puts a button on GitHub's web UI to run the workflow manually.

![The Run workflow button on the GitHub Actions screen](/images/posts/github-actions-docker-deploy/06-workflow-dispatch-button.png)

*The Run workflow button*

💭 I added it because it looked useful for testing: you can re-run a failed workflow, or check that it works without having to edit a file.

### jobs.build — defining the actual work

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
```

**jobs** is the section that defines what work this workflow does. **build** is the job's name (key), so you can change it. I called it build because it handles the Docker build and push.

**runs-on: ubuntu-latest** specifies the virtual machine environment to run on. Think of it as spinning up a runner with the latest Ubuntu and running the scripts we defined, one after another.

### steps — the order of tasks to perform

```yaml
steps:
  - name: Checkout code
    uses: actions/checkout@v4
```

**name** can be omitted. It is the label shown for that step in the GitHub Actions run view, so it isn't required, but it helps readability and debugging. It tells you what this step does in the sequence.

The **actions/checkout** action clones the source code of the current GitHub repository into the runner environment. Only once the code is copied to the runner can Docker build run and the paths defined in the yml be recognized.

### Docker Build & Push steps

```yaml
- name: Set up Docker Buildx
  uses: docker/setup-buildx-action@v2
```

This is the part that prepares the build environment.

```yaml
- name: Log in to DockerHub
  uses: docker/login-action@v3
  with:
    username: ${{ secrets.DOCKER_USERNAME }}
    password: ${{ secrets.DOCKER_PASSWORD }}
```

The DockerHub login step.

Notice that **username** and **password** come from secrets. DockerHub credentials and environment variables like .env must not be exposed outside, so I configured Secrets separately in the GitHub repository settings.

GitHub Secrets is a **secure store** provided by GitHub: it keeps sensitive data safe and makes it available only to workflows.

![Actions secrets screen in the GitHub repository settings](/images/posts/github-actions-docker-deploy/07-repository-secrets.png)

*You can set them in the settings of the repository that owns the Actions.*

One important point: don't put your real password in Docker Password. Create an Access Token instead!

**DockerHub → [Security Settings] → [New Access Token]**

Registering a token created there in Secrets is much safer, and Docker can also keep a log of its use.

You can set an expiry, and revoke it when needed..!

```yaml
- name: Set Docker Image Tag
  id: tag
  run: echo "value=$(date +%Y%m%d)-${GITHUB_SHA::7}" >> $GITHUB_OUTPUT
```

This creates the image tag from the build date plus the commit hash, like `20250328-abc1234`.

I originally set the tag to latest here too, but ran into these problems:

1. Precise versioning is hard. It's difficult to tell which commit an image was built from.
2. A cached image can mean pulling doesn't get you the newest image.
3. Pushing with `--no-cache` instead works around caching but makes every build take a long time, which is inefficient.

So I settled on this: generate a unique tag, and separately push latest by hand only when the work is done and stability is secured.

In short: **workflow tagging uses a "date-SHA" combination, and for actual production deploys I manage latest manually only when it is needed.**

```yaml
- name: Create .env file
  run: echo "${{ secrets.NAMI_ENV }}" > apps/nami/.env
```

Early on, the CI build failed because the .env file was missing. We had added .env to `.dockerignore` for security. To fix it, I registered the file's contents in Secrets and now generate it on the fly while the workflow runs.

```yaml
- name: Build and Push Nami Image
  uses: docker/build-push-action@v5
  with:
    context: .
    file: apps/nami/Dockerfile
    push: true
    tags: yourdockerid/nami:${{ steps.tag.outputs.value }}
```

Finally, the actual docker image build & push step.

**context:** the build root directory

**file:** path to the Dockerfile

**push:** if true, push the built image to DockerHub

**tags:** register it with the custom tag we created

💭 One more thing I'd like to apply later: since this is a monorepo, once everything is migrated there will be a docker-compose.yml at the root, and I'd like that custom tag to be pushed into the compose file automatically too. That would feel like true automation completed.

## Closing

This wasn't a simple copy-paste of a template; I built a workflow customized to my project and put it to use. One small automation secured both developer productivity and collaboration stability. Introducing the monorepo structure especially convinced me to make active use of GitHub Actions going forward.

I haven't been in backend for long, but I can feel myself understanding the whole flow and taking care of the details one by one. A real sense of growing.

When I first met GitHub Actions, it was so hard that I debugged it over and over. I often felt small next to the smooth skill of N-year developers.

But when you keep running into things head-on and getting them done one at a time, the concepts you need right now naturally sort themselves out and what to do next becomes clear. Keep learning steadily, and days like this come around. Lately every moment of developing is quite fun. I hope I never lose that feeling..!

### References

- [GitHub Actions](https://docs.github.com/actions)
- [Docker Hub](https://hub.docker.com/settings/security)
- [docker/build-push-action](https://github.com/docker/build-push-action)
- [Github Actions과 Docker을 활용한 CI/CD 구축](https://velog.io/@leeeeeyeon/Github-Actions%EA%B3%BC-Docker%EC%9D%84-%ED%99%9C%EC%9A%A9%ED%95%9C-CICD-%EA%B5%AC%EC%B6%95)

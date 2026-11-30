# Longhorn UI
[![Build Status](https://github.com/longhorn/longhorn-ui/actions/workflows/build.yml/badge.svg)](https://github.com/longhorn/longhorn-ui/actions/workflows/build.yml)
--------

Admin UI for Longhorn Manager

## Usage

Prerequisites:
* [Git](http://git-scm.com/)
* [Node.js](http://nodejs.org/) (with NPM)

Setup:
```bash
  git clone 'https://github.com/longhorn/longhorn-ui'
  cd 'longhorn-ui'
  npm ci
```
Run development server pointed at some Longhorn Manager API
```bash
  LONGHORN_MANAGER_IP="http://longhorn:9500/" npm run dev
```

If you are using Gnome as desktop environment, then you should use
```bash
  DE=generic LONGHORN_MANAGER_IP="http://longhorn:9500/" npm run dev
```

Compiling for distribution
```bash
  npm run build
```

Build and run a docker image, longhorn UI will listen on localhost:8000
```bash
  make
  make LONGHORN_MANAGER_IP=http://longhorn:9500 run
```

## Longhorn API token

When Longhorn Manager checks the callers of its REST API (API auth mode
`audit` or `enforced`), the proxy in the UI container presents the
ServiceAccount token of the UI pod on behalf of every UI user.

* The token is read from `/var/run/secrets/longhorn.io/api/token`
  (`LONGHORN_API_TOKEN_FILE`), a projected ServiceAccount token for the
  audience `longhorn-manager`. The Longhorn chart mounts it. Without the file,
  requests are forwarded as they arrive.
* The proxy sets the `Authorization` header on every request under `/v1`,
  websocket upgrades included, and replaces an `Authorization` header sent by
  the client.
* The file is checked every 60 seconds (`LONGHORN_API_TOKEN_POLL_SECONDS`).
  When the token changes, nginx is reloaded. Connections that are open at that
  time, such as websockets, uploads, and downloads, are served for up to 30
  minutes more (`LONGHORN_UI_WORKER_SHUTDOWN_TIMEOUT`) and are then closed. The
  UI reconnects its websockets by itself; a transfer that is still running
  after that time fails.

There is no per-user identity: everyone who can reach the UI acts with the
permissions of the UI ServiceAccount. Restrict who can reach the UI.

## Contribution

Please check [the main repo](https://github.com/longhorn/longhorn#community) for the contributing guide.


License
=======
Copyright (c) 2014-2019 The Longhorn Authors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

[http://www.apache.org/licenses/LICENSE-2.0](http://www.apache.org/licenses/LICENSE-2.0)

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

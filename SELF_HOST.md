# Creater Sampark self-hosting

This package targets one Linux host with Docker Engine, Compose v2, a local disk and outbound access to Docker Hub and the npm registry during build. It starts a fresh workspace. The live database, administrator password, private deliveries and uploaded media are not included. Keep the service private during testing. Payments are simulated and email is in preview mode.

## Install

Place both release files in a private directory on the server. Run these commands there.

```sh
sha256sum -c creater-sampark.tar.gz.sha256
mkdir sampark
tar xzf creater-sampark.tar.gz -C sampark
cd sampark
docker compose config
docker compose up -d --build --wait
docker compose ps
docker compose exec web node deploy/check.mjs
```

The default address is http://127.0.0.1:3100 on the server. From your computer, use an SSH tunnel such as `ssh -N -L 3110:127.0.0.1:3100 user@server` and open http://127.0.0.1:3110. Set APP_PORT in a local .env file to change the host port. The container uses port 3000.

The health check opens the workspace and initializes SQLite. From a private server terminal run `docker compose exec web cat /data/workspace/admin.txt` for the initial administrator credentials. Do not paste credentials into logs or chat. Use the regular sign-in form. To rotate the initial password run `docker compose exec web npm run reset-code -- admin@reelconnect.local` and enter the one-time code on Forgot password within ten minutes. The original file is not updated. The administrator address is a local identifier. One-click demo roles use separate browser data.

## Storage and updates

The named volume creater-sampark-data holds /data/workspace. SQLite includes accounts, private delivery files, messages and bookings. The media subfolder holds uploaded portfolio clips. Keep one replica on local storage, monitor disk space and avoid network filesystems. The non-root container needs write access as UID 1000. Keep the same DATA_VOLUME for updates. Back up first, then run `docker compose up -d --build --wait`. Never use down -v on a live volume.

## Backup

Run in the extracted project folder. Use a new backup directory name for each snapshot. Keep the backup folder writable only by the server operator and container user. The example assumes a host operator UID of 1000. If different, provision an access-controlled directory writable by UID 1000. The backup contains private data. Encrypt off-host copies.

```sh
mkdir -p -m 700 backups
docker compose stop web
docker compose run --rm --no-deps -v "$PWD/backups:/snap" web node deploy/snapshot.mjs backup /snap/first
docker compose up -d --wait
```

The utility checks database integrity and copies media while writes are stopped. Keep the administrator identifier separately. Password hashes are retained. Initial plaintext credentials are excluded.

## Restore or migrate

Restore only trusted backups. To migrate an existing workspace, stop its app and run the same backup script with Node 26 and RC_HOME set to the absolute path of its .reelconnect directory. Transfer the resulting snapshot privately. Do not put it in the build context.

Choose a new volume name to preserve the old volume. The restore refuses existing destinations and clears sessions, reset codes and queued outbound messages. Existing users must sign in again.

```sh
docker compose stop web
export DATA_VOLUME=creater-sampark-restored
docker compose run --rm --no-deps -v "$PWD/backups:/snap" web node deploy/snapshot.mjs restore /snap/first
docker compose up -d --wait
```

Verify a registered account, one booking and a video. Save DATA_VOLUME=creater-sampark-restored in the project .env for future commands. For rollback, stop the service and use the original volume and matching application version. A restored volume has no admin.txt. Use the reset command with the original administrator email.

## Optional reverse proxy

deploy/nginx.conf.example assumes nginx on the host. Replace the example hostname, certificate paths and port. Preserve the original Host and HTTPS forwarding header. Configure DNS, TLS, HTTP redirection, access controls and request limits on the host. Validate with nginx -t before reloading. Do not expose the container port directly. Check sign-in and uploads through the proxy. Before opening registration to the public, address upload quotas and scanning, external identity verification, privacy and retention policies and monitoring. Portfolio URLs are accessible to anyone with the link. Private deliveries require authentication. This package does not provision a domain or cloud account.

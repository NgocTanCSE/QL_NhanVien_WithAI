# Production Deployment Guide: ATS Recruitment System

This guide provides the exact commands and steps to deploy the ATS system on a Linux VPS (Ubuntu 22.04+).

## 1. Server Prerequisites

Connect to your VPS via SSH and install the necessary tools:

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Nginx & Certbot
sudo apt install nginx certbot python3-certbot-nginx -y
```

## 2. Clone and Configure

```bash
# Clone the repo
git clone <your-repo-url> /var/www/ats-system
cd /var/www/ats-system

# Create production environment file
cp .env.example .env.production
nano .env.production
```

> [!IMPORTANT]
> Ensure you set complex values for `JWT_SECRET` and `DATABASE_PASSWORD` in `.env.production`.

## 3. Launch the System

Using the production-optimized Docker Compose file:

```bash
# Build and start in detached mode
docker compose -f docker-compose.prod.yml up -d --build

# Run database migrations
docker exec -it ats_backend_prod npx prisma migrate deploy
```

## 4. Reverse Proxy & SSL (Nginx)

Create a site configuration for Nginx:

```bash
sudo nano /etc/nginx/sites-available/ats-system
```

Add the following content:

```nginx
server {
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
    }
}
```

Enable the site and get SSL:

```bash
sudo ln -s /etc/nginx/sites-available/ats-system /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# SSL Certificate
sudo certbot --nginx -d your-domain.com
```

## 5. Maintenance Commands

- **View Logs**: `docker compose -f docker-compose.prod.yml logs -f`
- **Restart**: `docker compose -f docker-compose.prod.yml restart`
- **Update Code**: `git pull && docker compose -f docker-compose.prod.yml up -d --build`

---

> [!TIP]
> Use a tool like **UptimeRobot** to monitor your production URL and get notified if the server goes down.

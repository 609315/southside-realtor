# Kubernetes scaffold (optional)

This layout mirrors the Docker Compose services: **postgres**, **api**, **web**, plus a **migrate Job** pattern.

## Prerequisites

- `kubectl` and a cluster (or local kind/k3s).
- Container images built and pushed to a registry your cluster can pull (replace image names in `overlays/prod/kustomization.yaml`).

## Apply

```bash
kubectl apply -k deploy/k8s/overlays/prod
```

## Secrets

`overlays/prod/kustomization.yaml` uses `secretGenerator` with **placeholder literals** for a hobby cluster. **Replace** `JWT_SECRET`, `DATABASE_URL`, and `POSTGRES_PASSWORD` before any real environment.

For production, prefer Sealed Secrets, External Secrets, or cloud secret managers instead of committed literals.

## Migrate job

The Job manifest is **not** included in the default kustomization (re-applying would conflict with completed Jobs). Run migrations manually when needed:

```bash
kubectl apply -f deploy/k8s/base/migrate-job.yaml
kubectl wait --for=condition=complete job/southside-migrate -n southside --timeout=120s
```

Edit `migrate-job.yaml` image to match your API image tag before applying. For Docker Compose, migrations run in the API container entrypoint instead.

## Ingress

Not included by default. Expose `web` Service with your cluster ingress controller, or use `kubectl port-forward svc/web 8080:80`.

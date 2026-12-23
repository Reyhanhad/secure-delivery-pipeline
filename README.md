# Secure Container Delivery Pipeline

A small Node.js API with a GitHub Actions pipeline that checks the source, scans the container, publishes an immutable image, attaches an SBOM and build provenance, and signs the image with Sigstore Cosign.

This is a local learning project. It does not need AWS, GCP, Azure, Docker Hub credentials, or a long-lived signing key. GitHub Actions publishes the image to GHCR when a change lands on `main`.

## Why this project

The Stock API Kubernetes project already covers containerization, GitOps, backups, and observability. This project focuses on the software supply chain: what the pipeline checks before release and how a user can verify that a published image came from this repository's GitHub workflow.

## Delivery flow

```text
Pull request or push to main
          |
          v
  npm ci -> unit tests
          |
          +----> Gitleaks secret scan
          |
          +----> Docker build -> Trivy image scan
          |
          v (main only, after checks pass)
   Build and push to GHCR
          |
          +----> attach SBOM and build provenance
          |
          +----> keyless Cosign signature through GitHub OIDC
```

## Stack

- Node.js 24 with the built-in HTTP server and test runner
- Docker with a Distroless Node.js runtime running as non-root
- GitHub Actions for CI/CD
- Gitleaks for secret detection
- Trivy for container vulnerability scanning
- GitHub Container Registry (GHCR) for images
- BuildKit SBOM and provenance attestations
- Cosign and Sigstore keyless image signing using GitHub OIDC

## Run locally

Requirements: Node.js 24 and Docker.

```bash
npm ci
npm test
npm start
```

In another terminal:

```bash
curl -i http://127.0.0.1:8080/healthz
curl -i http://127.0.0.1:8080/api/items
```

Build and run the container:

```bash
docker build -t secure-delivery-demo:local .
docker run --rm -p 8080:8080 secure-delivery-demo:local
```

The endpoints are `GET /healthz` and `GET /api/items`. Other paths return JSON 404; other methods return 405.

## GitHub Actions behavior

On a pull request and every push to `main`, the workflow runs unit tests, scans the repository for secrets, builds the image, and fails on fixable HIGH or CRITICAL Trivy findings. The `publish` job only runs after those checks pass on `main`.

The final image uses Google's Distroless Node.js 24 runtime. It contains Node.js and the app source, but no shell or package manager; the process runs as the non-root `nonroot` user. The `verify` job builds this same runtime image before scanning it.

The publish job tags the image with the full Git commit SHA, attaches an SBOM and minimal provenance, then signs the resulting image digest. The source repository and revision remain available for traceability. GitHub push-event metadata can also include commit author details; use GitHub's `users.noreply.github.com` email for commits to public repositories if you don't want a personal email address included. It uses GitHub's short-lived OIDC identity; there is no private signing key to store in repository secrets. Package publishing uses the workflow's `GITHUB_TOKEN` and the minimum `packages: write` permission.

After the first successful push to `main`, find the image under the repository's **Packages** page. To verify it, substitute the repository path, commit tag, and workflow identity shown in the successful run:

```bash
cosign verify \
  --certificate-identity-regexp='^https://github.com/OWNER/REPOSITORY/.github/workflows/secure-delivery.yml@refs/heads/main$' \
  --certificate-oidc-issuer=https://token.actions.githubusercontent.com \
  ghcr.io/owner/repository:COMMIT_SHA
```

## Project checklist

- [ ] Run the API and unit tests locally.
- [ ] Build and run the Docker image locally.
- [ ] Create a GitHub repository and push the project.
- [ ] Open a pull request and inspect each security check.
- [ ] Merge a passing change and confirm GHCR receives the SHA-tagged image.
- [ ] Inspect the image SBOM and provenance attestation.
- [ ] Verify the image's Cosign signature and explain the OIDC identity.
- [ ] Add only work that actually ran successfully to the CV.

## What to learn

1. Why `npm ci` makes CI use the lockfile.
2. Why secret scanning and vulnerability scanning catch different problems.
3. Why the image tag uses a commit SHA rather than `latest`.
4. What an SBOM and provenance statement tell you about an image.
5. How keyless signing proves which GitHub workflow published the digest.
6. Why the publish job has more permissions than the test-and-scan job.

## References

- [Gitleaks Action](https://github.com/gitleaks/gitleaks-action)
- [Trivy Action](https://github.com/aquasecurity/trivy-action)
- [Docker Build Push Action](https://github.com/docker/build-push-action)
- [Sigstore security model](https://docs.sigstore.dev/about/security/)

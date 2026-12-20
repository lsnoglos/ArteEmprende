#!/usr/bin/env bash
# Ejecutar en Cloud Shell con el ID del proyecto nuevo y dedicado a ArteEmprende.
set -euo pipefail
project=${1:?Indique el ID del proyecto de ArteEmprende}
[[ "$project" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]] || exit 2
number=$(gcloud projects describe "$project" --format='value(projectNumber)')
echo "Proyecto seleccionado: $project ($number)"
read -rp 'Confirmá el proyecto dedicado escribiendo su ID: ' check
[[ "$check" == "$project" ]] || exit 2
sa="arte-lector@$project.iam.gserviceaccount.com"
pool="projects/$number/locations/global/workloadIdentityPools/arte-pages"
gcloud services enable drive.googleapis.com sheets.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project="$project"
if ! gcloud iam service-accounts describe "$sa" --project="$project" >/dev/null 2>&1; then
  gcloud iam service-accounts create arte-lector --project="$project" --display-name="Lector de ArteEmprende"
fi
if ! gcloud iam workload-identity-pools describe arte-pages --project="$project" --location=global >/dev/null 2>&1; then
  gcloud iam workload-identity-pools create arte-pages --project="$project" --location=global --display-name="ArteEmprende Pages"
fi
provider=(--project="$project" --location=global --workload-identity-pool=arte-pages)
condition="assertion.repository_id == '1504532294' && assertion.repository_owner_id == '168380800' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref == 'lsnoglos/ArteEmprende/.github/workflows/pages.yml@refs/heads/main'"
if ! gcloud iam workload-identity-pools providers describe github "${provider[@]}" >/dev/null 2>&1; then
  gcloud iam workload-identity-pools providers create-oidc github "${provider[@]}" \
    --issuer-uri=https://token.actions.githubusercontent.com \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
    --attribute-condition="$condition"
fi
[[ "$(gcloud iam workload-identity-pools providers describe github "${provider[@]}" --format='value(attributeCondition)')" == "$condition" ]] || exit 3
[[ "$(gcloud iam workload-identity-pools providers list "${provider[@]}" --format='value(name)')" == "$pool/providers/github" ]] || exit 3
gcloud iam service-accounts add-iam-policy-binding "$sa" --project="$project" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$pool/attribute.repository_id/1504532294"
echo "WIF_PROVIDER=$pool/providers/github"
echo "SHEETS_READER=$sa"
echo "Compartí únicamente la hoja con ese correo como Lector. Completá las variables según README."

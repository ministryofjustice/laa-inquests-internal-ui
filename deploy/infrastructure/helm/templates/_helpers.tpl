{{/*
Expand the name of the chart.
*/}}
{{- define "laa-inquests-internal-ui.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
We truncate at 63 chars because some Kubernetes name fields are limited to this (by the DNS naming spec).
If release name contains chart name it will be used as a full name.
*/}}
{{- define "laa-inquests-internal-ui.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "laa-inquests-internal-ui.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "laa-inquests-internal-ui.labels" -}}
helm.sh/chart: {{ include "laa-inquests-internal-ui.chart" . }}
{{ include "laa-inquests-internal-ui.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "laa-inquests-internal-ui.selectorLabels" -}}
app.kubernetes.io/name: {{ include "laa-inquests-internal-ui.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
ModSecurity rule returning 406 for known bot-scanning paths listed in known-bot-scan-paths.txt.
Renders nothing if the list is empty. Must not contain single quotes (breaks the nginx config).
*/}}
{{- define "laa-inquests-internal-ui.botScanRule" -}}
{{- $paths := list -}}
{{- $githubTeam := ternary "laa-inquests-prod" "laa-inquests" (eq .Values.env.ENVIRONMENT "prod") -}}
{{- range .Files.Lines "known-bot-scan-paths.txt" -}}
  {{- $line := trim . -}}
  {{- if and $line (not (hasPrefix "#" $line)) -}}
    {{- $paths = append $paths (regexQuoteMeta (trimAll "/" $line)) -}}
  {{- end -}}
{{- end -}}
{{- if $paths -}}
SecRule REQUEST_FILENAME "@rx ^/?({{ join "|" $paths }})/?$" "id:1000001,phase:1,t:none,t:urlDecodeUni,t:normalizePath,deny,status:406,log,auditlog,tag:github_team={{$githubTeam}},logdata:%{SERVER_NAME},msg:\"Known bot scanning path\""
{{- end -}}
{{- end }}

{{/*
Create the name of the service account to use
*/}}
{{- define "laa-inquests-internal-ui.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "laa-inquests-internal-ui.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}

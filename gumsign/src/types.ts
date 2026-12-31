export type VaultTab = 'all' | 'signed' | 'revoked' | 'missingP12';

export interface Certificate {
  id: number;
  name: string;
  status: string;
  valid_from: string;
  valid_to: string;
  folder_name: string;
  nickname: string | null;
}

export type CertLists = Record<VaultTab, Certificate[]>;

export interface CheckerCertificate {
  'Certificate Type'?: string;
  'Common Name'?: string;
  'Organization'?: string;
  'Serial Number'?: string;
  'Team ID'?: string;
  'Status'?: string;
  'Revocation Time'?: string;
  'Valid From'?: string;
  'Valid To'?: string;
  'MD5'?: string;
  'SHA1'?: string;
  'SHA256'?: string;
  ocsp_url?: string;
  [key: string]: unknown;
}

export interface ProvisioningProfile {
  'Team Name'?: string;
  'Name'?: string;
  'App ID Name'?: string;
  'UUID'?: string;
  'Time to Live'?: number;
  'Valid From'?: string;
  'Valid To'?: string;
  'Platforms'?: string[];
  'Entitlements'?: Record<string, unknown>;
  'Provisions All Devices'?: boolean;
  [key: string]: unknown;
}

export interface CheckerResult {
  certificates?: CheckerCertificate[];
  provisioning_profile?: ProvisioningProfile;
  error?: string;
  detail?: string;
}

export interface CrackerResult {
  success?: boolean;
  password?: string;
  message?: string;
  error?: string;
  detail?: string;
}

export type WordlistMode = 'default' | 'custom_file' | 'custom_text';

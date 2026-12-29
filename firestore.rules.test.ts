/**
 * Firestore Security Rules Test Specification (Dirty Dozen Verification)
 * Run against Firebase Emulator with @firebase/rules-unit-testing when installed locally.
 */

export const DIRTY_DOZEN_TEST_CASES = [
  { id: 1, name: 'Privilege escalation on signup', collection: 'users', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Shadow field injection on profile update', collection: 'users', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Balance forgery on profile update', collection: 'users', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unverified admin email spoof on settings write', collection: 'settings', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Cross-user PII get on users', collection: 'users', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Non-admin list scraping on users', collection: 'users', op: 'list', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Self-approved buy transaction create', collection: 'transactions', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Cross-user transaction create', collection: 'transactions', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Terminal state flip by non-admin', collection: 'transactions', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'ID poisoning with invalid characters', collection: 'transactions', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Non-admin write to settings/app', collection: 'settings', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Client backdated createdAt timestamp forgery', collection: 'rewardClaims', op: 'create', expected: 'PERMISSION_DENIED' },
] as const;

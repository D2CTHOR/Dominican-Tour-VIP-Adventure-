const RateLimit = {
  maxAttempts: 5,
  lockoutTime: 15 * 60,
  storageKey: 'loginAttempts',
  
  recordFailedAttempt() {
    const now = Date.now();
    const attempts = JSON.parse(localStorage.getItem(this.storageKey) || '[]');
    attempts.push(now);
    const recentAttempts = attempts.filter(time => now - time < this.lockoutTime * 1000);
    localStorage.setItem(this.storageKey, JSON.stringify(recentAttempts));
    return recentAttempts.length;
  },
  
  isLocked() {
    const attempts = JSON.parse(localStorage.getItem(this.storageKey) || '[]');
    return attempts.length >= this.maxAttempts;
  },
  
  getWaitTime() {
    const attempts = JSON.parse(localStorage.getItem(this.storageKey) || '[]');
    if (attempts.length === 0) return 0;
    const oldestAttempt = attempts[0];
    const now = Date.now();
    const elapsedSeconds = (now - oldestAttempt) / 1000;
    const remainingSeconds = this.lockoutTime - elapsedSeconds;
    if (remainingSeconds <= 0) {
      localStorage.setItem(this.storageKey, '[]');
      return 0;
    }
    return Math.ceil(remainingSeconds / 60);
  },
  
  reset() {
    localStorage.removeItem(this.storageKey);
  },
  
  getAttemptCount() {
    const attempts = JSON.parse(localStorage.getItem(this.storageKey) || '[]');
    return attempts.length;
  }
};
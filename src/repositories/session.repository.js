export class SessionRepository {
    constructor(sessionModel) {
        this.sessionModel = sessionModel;
    }

    async createSession(sessionData) {
        return this.sessionModel.create(sessionData);
    }

    async findActiveSession(refreshTokenHash) {
        return this.sessionModel.findOne({ refreshTokenHash, revoked: false });
    }

    async revokeUserSessions(userId) {
        return this.sessionModel.updateMany({ user: userId, revoked: false }, { revoked: true });
    }

    async updateSessionRefreshToken(session, newRefreshTokenHash) {
        session.refreshTokenHash = newRefreshTokenHash;
        return session.save();
    }

    async revokeSession(session) {
        session.revoked = true;
        return session.save();
    }
}

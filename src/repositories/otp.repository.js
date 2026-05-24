export class OtpRepository {
    constructor(otpModel) {
        this.otpModel = otpModel;
    }

    async createOtp(otpData) {
        return this.otpModel.create(otpData);
    }

    async findOtp(email, otpHash) {
        return this.otpModel.findOne({ email, otpHash });
    }

    async deleteUserOtps(userId) {
        return this.otpModel.deleteMany({ user: userId });
    }
}

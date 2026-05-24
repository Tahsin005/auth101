export class UserRepository {
    constructor(userModel) {
        this.userModel = userModel;
    }

    async findByUsernameOrEmail(username, email) {
        return this.userModel.findOne({ $or: [{ username }, { email }] });
    }

    async findByEmail(email) {
        return this.userModel.findOne({ email });
    }

    async findById(id) {
        return this.userModel.findById(id);
    }

    async create(userData) {
        return this.userModel.create(userData);
    }

    async verifyUser(userId) {
        return this.userModel.findByIdAndUpdate(userId, { verified: true }, { new: true });
    }
}

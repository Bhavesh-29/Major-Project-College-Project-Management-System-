import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'



const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true , "Name is required"],
        trim: true,
        maxLength: [50, "Name cannot exceed 30 character"]
    },
    email: {
        type: String,
        required: [true , "Email is required"],
        unique: true,
        lowercase:true,
         match: [/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/," please fill a valiid email"],
    },
    password: {
         type: String,
        required: [true , "Password is required"],
        select: false,
        minLength: [8, "Password must be at least 8 characters long"]
    },
    role: {
         type: String,
         default:  "Student",
         enum: ["Student" , "Teacher" , "Admin"]
    },
    resetPasswordToken: String,
    resetPasswordExpired: Date,

    department: {
        type: String,
        trim: true,
        default: null,
    },
    expertise: {
        type: [String],
        default: [],
    },
    maxStudent: {
        type: Number,
        default: 10,
        min: [1, "Min Student must be atleast 1"],
    },
    assignedStudents: [
        {
            type: mongoose.Schema.Types.ObjectId,
        },
    ],
    guide: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
    },
    project: {
         type: mongoose.Schema.Types.ObjectId,
         ref: "Project",
         default: null,
    }
},
{
    timestamps: true,
})

  userSchema.pre("save", async function(next){
    if(!this.isModified("password")){
        next();
    }
    this.password = await bcrypt.hash(this.password, 10);
  })

 userSchema.methods.generateToken = function () {
    return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
       expiresIn: process.env.JWT_EXPIRE, 
    });
 };

  userSchema.methods.comparePassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password); 
 };

  userSchema.methods.hasCapacity =  function () {
    if(this.role !== "Teacher") return false;
    return this.assignedStudents.length < this.maxStudent;
 };

 userSchema.methods.getResetPasswordToken = function (){
    const resetToken  = crypto.randomBytes(20).toString("hex");


    this.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    this.resetPasswordExpired = Date.now() + 15 * 60 * 1000;

    return resetToken;
 }

export const User = mongoose.model("User", userSchema);
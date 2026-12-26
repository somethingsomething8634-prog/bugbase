const mongoose = require("mongoose");

const Invitation = require("../models/Invitation");
const Project = require("../models/Project");
const User = require("../models/User");

const {
    createNotification
} = require("../utils/notificationService");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const emitInvitationUpdate = (req, userId, action) => {
    try {
        const io = req.app.get("io");

        if (!io) return;

        io.to(`user:${userId}`).emit("invitations-updated", {
            action
        });
    } catch (error) {
        console.error("Invitation socket emission error:", error);
    }
};

const sendInvitationNotification = async (
    req,
    invitation,
    project,
    inviter
) => {
    try {
        const io = req.app.get("io");

        await createNotification({
            recipient: invitation.invitedUser,
            sender: inviter._id,
            project: project._id,
            type: "project_invitation",
            message: `${inviter.name} invited you to join ${project.name}.`,
            linkTo: "/invitations",
            io
        });
    } catch (error) {
        console.error("Invitation notification error:", error);
    }
};

const sendInvitation = async (req, res) => {
    try {
        const projectId = req.params.projectId || req.body.projectId;
        const { email } = req.body;

        if (!isValidId(projectId)) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const inviterId = req.user._id;

        if (!project.owner.equals(inviterId)) {
            return res.status(403).json({
                message: "Only the project owner can invite members"
            });
        }

        const invitedUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!invitedUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (invitedUser._id.equals(inviterId)) {
            return res.status(400).json({
                message: "You cannot invite yourself"
            });
        }

        if (project.members.some(member =>
            member.user && member.user.equals(invitedUser._id)
        )) {
            return res.status(400).json({
                message: "User is already a project member"
            });
        }

        const existingInvitation = await Invitation.findOne({
            project: projectId,
            invitedUser: invitedUser._id,
            status: "pending"
        });

        if (existingInvitation) {
            return res.status(400).json({
                message: "Invitation already sent"
            });
        }

        const invitation = await Invitation.create({
            project: projectId,
            invitedBy: inviterId,
            invitedUser: invitedUser._id,
            status: "pending",
            expiresAt: new Date(
                Date.now() + 7 * 24 * 60 * 60 * 1000
            )
        });

        await sendInvitationNotification(
            req,
            invitation,
            project,
            req.user
        );

        emitInvitationUpdate(
            req,
            invitedUser._id.toString(),
            "created"
        );

        return res.status(201).json({
            message: "Invitation sent successfully",
            invitation
        });
    } catch (error) {
        console.error("Send invitation error:", error);

        return res.status(500).json({
            message: "Failed to send invitation"
        });
    }
};

const getMyInvitations = async (req, res) => {
    try {
        const invitations = await Invitation.find({
            invitedUser: req.user._id,
            status: "pending"
        })
            .populate("project", "name description")
            .populate("invitedBy", "name email")
            .sort({
                createdAt: -1
            });

        return res.status(200).json(invitations);
    } catch (error) {
        console.error("Get invitations error:", error);

        return res.status(500).json({
            message: "Failed to fetch invitations"
        });
    }
};

const acceptInvitation = async (req, res) => {
    try {
        const { invitationId } = req.params;

        if (!isValidId(invitationId)) {
            return res.status(400).json({
                message: "Invalid invitation ID"
            });
        }

        const pendingInvitation = await Invitation.findOne({
            _id: invitationId,
            invitedUser: req.user._id,
            status: "pending"
        });

        if (!pendingInvitation) {
            return res.status(404).json({
                message: "This invitation is no longer available."
            });
        }

        if (pendingInvitation.expiresAt < new Date()) {
            pendingInvitation.status = "expired";
            await pendingInvitation.save();

            emitInvitationUpdate(
                req,
                req.user._id.toString(),
                "expired"
            );

            return res.status(400).json({
                message: "Invitation has expired"
            });
        }

        const project = await Project.findById(
            pendingInvitation.project
        );

        if (!project) {
            return res.status(404).json({
                message: "This invitation is no longer available."
            });
        }

        const acceptedInvitation = await Invitation.findOneAndUpdate(
            {
                _id: invitationId,
                invitedUser: req.user._id,
                status: "pending"
            },
            {
                status: "accepted"
            },
            {
                new: true
            }
        );

        if (!acceptedInvitation) {
            return res.status(404).json({
                message: "This invitation is no longer available."
            });
        }

        const latestProject = await Project.findById(
            acceptedInvitation.project
        );

        if (!latestProject) {
            await Invitation.findByIdAndDelete(
                acceptedInvitation._id
            );

            emitInvitationUpdate(
                req,
                req.user._id.toString(),
                "project_deleted"
            );

            return res.status(404).json({
                message: "This invitation is no longer available."
            });
        }

        try {
            const alreadyMember = latestProject.members.some(member =>
                member.user && member.user.equals(req.user._id)
            );

            if (!alreadyMember) {
                latestProject.members.push(req.user._id);

                latestProject.roles.push({
                    user: req.user._id,
                    role: "member"
                });

                await latestProject.save();
            }
        } catch (membershipError) {
            await Invitation.findByIdAndUpdate(
                acceptedInvitation._id,
                {
                    status: "pending"
                }
            );

            throw membershipError;
        }

        try {
            const io = req.app.get("io");

            await createNotification({
                recipient: latestProject.owner,
                sender: req.user._id,
                project: latestProject._id,
                type: "invitation_accepted",
                message: `${req.user.name} accepted your invitation to ${latestProject.name}.`,
                linkTo: `/projects/${latestProject._id}`,
                io
            });
        } catch (notificationError) {
            console.error(
                "Invitation acceptance notification error:",
                notificationError
            );
        }

        emitInvitationUpdate(
            req,
            req.user._id.toString(),
            "accepted"
        );

        emitInvitationUpdate(
            req,
            latestProject.owner.toString(),
            "accepted"
        );

        return res.status(200).json({
            message: "Invitation accepted successfully",
            project: latestProject
        });
    } catch (error) {
        console.error("Accept invitation error:", error);

        return res.status(500).json({
            message: "Failed to accept invitation"
        });
    }
};

const rejectInvitation = async (req, res) => {
    try {
        const { invitationId } = req.params;

        if (!isValidId(invitationId)) {
            return res.status(400).json({
                message: "Invalid invitation ID"
            });
        }

        const pendingInvitation = await Invitation.findOne({
            _id: invitationId,
            invitedUser: req.user._id,
            status: "pending"
        });

        if (!pendingInvitation) {
            return res.status(404).json({
                message: "This invitation is no longer available."
            });
        }

        if (pendingInvitation.expiresAt < new Date()) {
            pendingInvitation.status = "expired";
            await pendingInvitation.save();

            emitInvitationUpdate(
                req,
                req.user._id.toString(),
                "expired"
            );

            return res.status(400).json({
                message: "Invitation has expired"
            });
        }

        const project = await Project.findById(
            pendingInvitation.project
        );

        if (!project) {
            return res.status(404).json({
                message: "This invitation is no longer available."
            });
        }

        const rejectedInvitation = await Invitation.findOneAndUpdate(
            {
                _id: invitationId,
                invitedUser: req.user._id,
                status: "pending"
            },
            {
                status: "rejected"
            },
            {
                new: true
            }
        );

        if (!rejectedInvitation) {
            return res.status(404).json({
                message: "This invitation is no longer available."
            });
        }

        try {
            const io = req.app.get("io");

            await createNotification({
                recipient: project.owner,
                sender: req.user._id,
                project: project._id,
                type: "invitation_rejected",
                message: `${req.user.name} rejected your invitation to ${project.name}.`,
                linkTo: `/projects/${project._id}`,
                io
            });
        } catch (notificationError) {
            console.error(
                "Invitation rejection notification error:",
                notificationError
            );
        }

        emitInvitationUpdate(
            req,
            req.user._id.toString(),
            "rejected"
        );

        emitInvitationUpdate(
            req,
            project.owner.toString(),
            "rejected"
        );

        return res.status(200).json({
            message: "Invitation rejected successfully"
        });
    } catch (error) {
        console.error("Reject invitation error:", error);

        return res.status(500).json({
            message: "Failed to reject invitation"
        });
    }
};

module.exports = {
    sendInvitation,
    getMyInvitations,
    acceptInvitation,
    rejectInvitation
};
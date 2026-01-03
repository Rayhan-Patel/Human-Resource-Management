class UserRoleUpdateService:
    """
    Handles user role update business logic.
    """

    def __init__(self, actor, target_user, new_role):
        self.actor = actor
        self.target_user = target_user
        self.new_role = new_role

    def execute(self):
        # Prevent changing admin roles
        if self.target_user.is_admin:
            raise ValueError("Cannot change admin role")

        old_role = self.target_user.role

        self.target_user.role = self.new_role
        self.target_user.save(update_fields=["role"])

        return {
            "old_role": old_role,
            "new_role": self.new_role,
            "user": self.target_user,
        }

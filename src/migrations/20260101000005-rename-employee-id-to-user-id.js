'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.renameColumn('users', 'employee_id', 'user_id');
    await queryInterface.sequelize.query(
      "UPDATE users SET user_id = REGEXP_REPLACE(user_id, '^EMP-', '') WHERE user_id LIKE 'EMP-%'"
    );
  },

  async down(queryInterface) {
    await queryInterface.renameColumn('users', 'user_id', 'employee_id');
  },
};

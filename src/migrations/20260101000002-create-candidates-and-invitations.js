'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('candidate_invitations', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      token_hash: {
        type: Sequelize.STRING(255),
        unique: true,
        allowNull: false,
      },
      token_preview: {
        type: Sequelize.STRING(32),
        allowNull: true,
      },
      candidate_name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      candidate_email: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      candidate_phone: {
        type: Sequelize.STRING(30),
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('sent', 'pending', 'completed', 'expired', 'revoked'),
        defaultValue: 'sent',
        allowNull: false,
      },
      invited_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      candidate_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      sent_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      completed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      resend_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.addIndex('candidate_invitations', ['candidate_email']);
    await queryInterface.addIndex('candidate_invitations', ['status']);
    await queryInterface.addIndex('candidate_invitations', ['invited_by']);

    await queryInterface.createTable('candidates', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        unique: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      invitation_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'candidate_invitations', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      full_name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING(255),
        unique: true,
        allowNull: false,
      },
      phone: {
        type: Sequelize.STRING(30),
        allowNull: true,
      },
      location: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      headline: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      summary: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      total_experience_years: {
        type: Sequelize.DECIMAL(4, 1),
        defaultValue: 0,
        allowNull: false,
      },
      current_salary: {
        type: Sequelize.STRING(60),
        allowNull: true,
      },
      expected_salary: {
        type: Sequelize.STRING(60),
        allowNull: true,
      },
      notice_period: {
        type: Sequelize.STRING(60),
        allowNull: true,
      },
      preferred_roles: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      preferred_locations: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      status: {
        type: Sequelize.ENUM(
          'new',
          'screening',
          'shortlisted',
          'interviewing',
          'offered',
          'hired',
          'rejected',
          'on_hold'
        ),
        defaultValue: 'new',
        allowNull: false,
      },
      profile_completion: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false,
      },
      photo_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      resume_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      source: {
        type: Sequelize.STRING(60),
        defaultValue: 'invitation',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.addIndex('candidates', ['status']);
    await queryInterface.addIndex('candidates', ['location']);
    await queryInterface.addIndex('candidates', ['email']);

    await queryInterface.createTable('candidate_education', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      candidate_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'candidates', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      institution: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      degree: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      field_of_study: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      start_year: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      end_year: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      grade: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.createTable('candidate_experience', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      candidate_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'candidates', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      company_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      job_title: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      location: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      start_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      end_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      is_current: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.createTable('candidate_skills', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      candidate_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'candidates', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      skill_name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      proficiency: {
        type: Sequelize.ENUM('beginner', 'intermediate', 'advanced', 'expert'),
        defaultValue: 'intermediate',
        allowNull: false,
      },
      years_of_experience: {
        type: Sequelize.DECIMAL(4, 1),
        defaultValue: 1,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.addIndex('candidate_skills', ['skill_name']);

    await queryInterface.createTable('candidate_documents', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      candidate_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'candidates', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      document_type: {
        type: Sequelize.ENUM('resume', 'photo', 'certificate', 'id_proof', 'other'),
        defaultValue: 'other',
        allowNull: false,
      },
      file_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      original_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      mime_type: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      file_size: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      file_path: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      uploaded_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.createTable('candidate_status_history', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      candidate_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'candidates', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      previous_status: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      new_status: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      remarks: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      changed_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('candidate_status_history');
    await queryInterface.dropTable('candidate_documents');
    await queryInterface.dropTable('candidate_skills');
    await queryInterface.dropTable('candidate_experience');
    await queryInterface.dropTable('candidate_education');
    await queryInterface.dropTable('candidates');
    await queryInterface.dropTable('candidate_invitations');
  },
};

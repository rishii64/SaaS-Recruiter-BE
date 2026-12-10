module.exports = (sequelize, DataTypes) => {
  const SalesLead = sequelize.define(
    'SalesLead',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      company_name: { type: DataTypes.STRING(200), allowNull: false },
      contact_name: { type: DataTypes.STRING(150), allowNull: false },
      contact_email: { type: DataTypes.STRING(255), allowNull: false },
      contact_phone: { type: DataTypes.STRING(30), allowNull: true },
      industry: { type: DataTypes.STRING(120), allowNull: true },
      source: { type: DataTypes.STRING(80), defaultValue: 'outbound' },
      estimated_value: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
      stage: {
        type: DataTypes.ENUM('new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'),
        defaultValue: 'new',
        allowNull: false,
      },
      assigned_to: { type: DataTypes.UUID, allowNull: true },
      next_follow_up_at: { type: DataTypes.DATE, allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
      converted_employer_id: { type: DataTypes.UUID, allowNull: true },
    },
    { tableName: 'sales_leads', underscored: true }
  );

  SalesLead.associate = (db) => {
    SalesLead.belongsTo(db.User, { foreignKey: 'assigned_to', as: 'assignee' });
    SalesLead.belongsTo(db.Employer, { foreignKey: 'converted_employer_id', as: 'convertedEmployer' });
    SalesLead.hasMany(db.LeadActivity, { foreignKey: 'lead_id', as: 'activities' });
  };

  return SalesLead;
};

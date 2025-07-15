require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

async function createPartner() {
  const prisma = new PrismaClient();
  
  try {
    const partner = await prisma.partner.create({
      data: {
        name: 'HealthPlanOne',
        displayName: 'Health Plan One',
        industry: 'Healthcare',
        tier: 'Premium',
        defaultTargetCpa: 50.00
      }
    });
    
    console.log('Partner created:', partner);
  } catch (error) {
    console.error('Error creating partner:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createPartner();

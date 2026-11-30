
import { prisma } from "../src/config/db.js";
import bcryptjs from "bcryptjs";

const main = async () => {
    // 1. Create roles if they don't exist
    const getOrCreateRole = async (name) => {
        const existingRole = await prisma.role.findUnique({
            where: { name },
        });

        if (existingRole) {
            return existingRole;
        }

        return prisma.role.create({
            data: { name },
        });
    };

    const ownerRole = await getOrCreateRole("OWNER");
    const adminRole = await getOrCreateRole("ADMIN");
    const buyerRole = await getOrCreateRole("BUYER");
    const sellerRole = await getOrCreateRole("SELLER");
    const siteAdminRole = await getOrCreateRole("SITE_ADMIN");

    // 2. Create or update the verified test company
    const company = await prisma.company.upsert({
        where: {
            email: "rescue.test@example.com",
        },
        update: {
            name: "BIKIA Test Company",
            phone: "201000000002",
            country: "Egypt",
            city: "Assiut",
            street: "Test Street",
            verificationStatus: "VERIFIED",
            status: "verified",
        },
        create: {
            name: "BIKIA Test Company",
            email: "rescue.test@example.com",
            phone: "201000000002",
            country: "Egypt",
            city: "Assiut",
            street: "Test Street",
            verificationStatus: "VERIFIED",
            status: "verified",
        },
    });

    // 3. Hash the test password
    const hashedPassword = await bcryptjs.hash("OwnerTest123!", 10);

    // 4. Create or update the test owner
    const owner = await prisma.user.upsert({
        where: {
            email: "owner.test@example.com",
        },
        update: {
            name: "BIKIA Test Owner",
            password: hashedPassword,
            phone: "201000000001",
            status: "ACTIVE",

            company: {
                connect: { id: company.id },
            },

            roles: {
                set: [{ id: ownerRole.id }],
            },
        },
        create: {
            name: "BIKIA Test Owner",
            email: "owner.test@example.com",
            password: hashedPassword,
            phone: "201000000001",
            status: "ACTIVE",

            company: {
                connect: { id: company.id },
            },

            roles: {
                connect: [{ id: ownerRole.id }],
            },
        },
    });

    // 5. Create or update test seller
  const seller = await prisma.user.upsert({
    where: {
      email: "seller.test@example.com",
    },
    update: {
      name: "BIKIA Test Seller",
      password: await bcryptjs.hash("Test@12345", 10),
      phone: "201000000003",
      status: "ACTIVE",
      company: {
        connect: { id: company.id },
      },
      roles: {
        set: [{ id: sellerRole.id }],
      },
    },
    create: {
      name: "BIKIA Test Seller",
      email: "seller.test@example.com",
      password: await bcryptjs.hash("Test@12345", 10),
      phone: "201000000003",
      status: "ACTIVE",
      company: {
        connect: { id: company.id },
      },
      roles: {
        connect: [{ id: sellerRole.id }],
      },
    },
  });

  // 6. Create or update test buyer
  const buyer = await prisma.user.upsert({
    where: {
      email: "buyer.test@example.com",
    },
    update: {
      name: "BIKIA Test Buyer",
      password: await bcryptjs.hash("Test@12345", 10),
      phone: "201000000004",
      status: "ACTIVE",
      company: {
        connect: { id: company.id },
      },
      roles: {
        set: [{ id: buyerRole.id }],
      },
    },
    create: {
      name: "BIKIA Test Buyer",
      email: "buyer.test@example.com",
      password: await bcryptjs.hash("Test@12345", 10),
      phone: "201000000004",
      status: "ACTIVE",
      company: {
        connect: { id: company.id },
      },
      roles: {
        connect: [{ id: buyerRole.id }],
      },
    },
  });
  // 7. Create or update test site admin
  const siteAdmin = await prisma.user.upsert({
    where: {
        email: "siteadmin.test@example.com",
    },
    update: {
        name: "BIKIA Site Admin",
        password: await bcryptjs.hash("Test@12345", 10),
        phone: "201000000005",
        status: "ACTIVE",
        roles: {
            set: [{ id: siteAdminRole.id }],
        },
    },
    create: {
        name: "BIKIA Site Admin",
        email: "siteadmin.test@example.com",
        password: await bcryptjs.hash("Test@12345", 10),
        phone: "201000000005",
        status: "ACTIVE",
        roles: {
            connect: [{ id: siteAdminRole.id }],
        },
    },
  });

    console.log("\nSeed completed successfully!");
    console.log("--------------------------------");
    console.log("Company:", company.name);
    console.log("Company verification:", company.verificationStatus);
    console.log("Owner name:", owner.name);
    console.log("Owner email:", owner.email);
    console.log("Test password: OwnerTest123!");
    console.log("Available roles:", [
        ownerRole.name,
        adminRole.name,
        buyerRole.name,
        sellerRole.name,
    ]);
};

main()
    .catch((error) => {
        console.error("Seed failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

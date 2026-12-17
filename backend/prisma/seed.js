// Adds demo accounts and published demo listings. Safe to run more than once:
// anything that already exists is left alone.
//
//   npm run seed
//
// Photos are free-licence images from Unsplash. If Cloudinary is configured,
// they are copied into your Cloudinary account first, so the listings don't
// depend on Unsplash staying online.
require('dotenv').config();
const bcrypt = require('bcrypt');
const prisma = require('../src/config/prisma');
const cloudinary = require('../src/config/cloudinary');

const DEMO_ACCOUNTS = [
    { name: 'Selam Homes (demo owner)', email: 'demo.owner@example.com', password: 'DemoOwner2026!', role: 'OWNER' },
    { name: 'Demo Renter', email: 'demo.user@example.com', password: 'DemoUser2026!', role: 'USER' },
];

const unsplash = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=75`;

const LISTINGS = [
    {
        title: 'Bright 2-Bedroom Apartment near Bole Medhanialem',
        location: 'Bole, Addis Ababa',
        price: 45000,
        description: 'For rent, ETB per month. A sunny 2-bedroom, 2-bathroom apartment on the 5th floor, a short walk from Bole Medhanialem and Edna Mall. Fitted kitchen, backup water tank, lift, guarded parking and fast fibre internet.',
        photos: ['1682184805271-11671b7ecf4c', '1616594039964-ae9021a400a0', '1556911220-bff31c812dba'],
    },
    {
        title: 'Family Villa with Garden in CMC',
        location: 'CMC, Addis Ababa',
        price: 28500000,
        description: 'For sale. A 4-bedroom G+1 villa on a 350 m² plot in a quiet CMC compound: large living and dining area, modern kitchen, servant quarters, private garden and parking for two cars. Title deed ready.',
        photos: ['1600596542815-ffad4c1539a9', '1757924461488-ef9ad0670978', '1617228069096-4638a7ffc906'],
    },
    {
        title: 'Furnished Studio in Kazanchis',
        location: 'Kazanchis, Addis Ababa',
        price: 22000,
        description: 'For rent, ETB per month. A fully furnished studio close to the UNECA compound and the light rail. Bed, sofa, kitchenette, washing machine and Wi-Fi included. Ideal for a young professional.',
        photos: ['1662454419716-c4c504728811', '1622372738946-62e02505feb3'],
    },
    {
        title: 'Modern Office Floor on Bole Road',
        location: 'Bole Road, Addis Ababa',
        price: 180000,
        description: 'For rent, ETB per month. A 320 m² open-plan office floor in a new glass building on Bole Road. Meeting rooms, kitchenette, two lifts, standby generator and 10 parking spaces.',
        photos: ['1497366811353-6870744d04b2', '1497366754035-f200968a6e72', '1768836180167-6d4a25c421b2'],
    },
    {
        title: '3-Bedroom Apartment in Ayat',
        location: 'Ayat, Addis Ababa',
        price: 9800000,
        description: 'For sale. A 3-bedroom, 140 m² apartment in a gated Ayat real-estate site with a playground, 24-hour security and shared parking. Close to schools and the light rail terminal.',
        photos: ['1545324418-cc1a3fa10c00', '1758957701419-2c6e266f7988', '1505693416388-ac5ce068fe85'],
    },
    {
        title: 'Penthouse with City Views in Sarbet',
        location: 'Sarbet, Addis Ababa',
        price: 95000,
        description: 'For rent, ETB per month. A top-floor penthouse with a wraparound terrace and views over the city: 3 bedrooms, open kitchen with island, home office and two parking spaces.',
        photos: ['1624204386084-dd8c05e32226', '1616486029423-aaa4789e8c9a', '1785535573585-8f962fa3cda5'],
    },
    {
        title: 'Lakeside Guest House in Bishoftu',
        location: 'Bishoftu, Oromia',
        price: 35000000,
        description: 'For sale. A 6-room guest house near Lake Kuriftu with a pool, outdoor lounge and staff quarters. Operating business with steady weekend bookings; an hour from Addis Ababa on the expressway.',
        photos: ['1613977257363-707ba9348227', '1706808849780-7a04fbac83ef'],
    },
    {
        title: 'Townhouse near Summit Condominiums',
        location: 'Summit, Addis Ababa',
        price: 38000,
        description: 'For rent, ETB per month. A 3-bedroom townhouse with a small private yard, separate laundry room and covered parking, in a calm neighbourhood next to Summit condominiums.',
        photos: ['1721815693498-cc28507c0ba2', '1603072845032-7b5bd641a82a'],
    },
    {
        title: 'Street-Front Shop Space in Piassa',
        location: 'Piassa, Addis Ababa',
        price: 60000,
        description: 'For rent, ETB per month. A 90 m² ground-floor shop with large display windows on a busy Piassa street. Suits a café, pharmacy or retail store. Back storage room and shared toilet.',
        photos: ['1780653503232-8d0bb70550bb', '1763306934305-39de4bbf19d9'],
    },
    {
        title: 'Compact 1-Bedroom near Megenagna',
        location: 'Megenagna, Addis Ababa',
        price: 18000,
        description: 'For rent, ETB per month. A tidy 1-bedroom apartment two minutes from Megenagna square and its minibus routes. Newly painted, with a balcony and water tank.',
        photos: ['1614622350812-96b09c78af77', '1595526114035-0d45ed16cfbf'],
    },
    {
        title: 'Lake-View Apartment in Hawassa',
        location: 'Hawassa, Sidama',
        price: 25000,
        description: 'For rent, ETB per month. A furnished 2-bedroom apartment a short walk from Lake Hawassa and the Amora Gedel park. Balcony with lake views, secure parking and backup power.',
        photos: ['1775733924031-521cd86c69cc', '1638454795595-0a0abf68614d'],
    },
    {
        title: 'Contemporary Villa in Old Airport',
        location: 'Old Airport, Addis Ababa',
        price: 42000000,
        description: 'For sale. A contemporary 5-bedroom villa with a pool, landscaped garden and modern kitchen, in the embassy-lined Old Airport area. 500 m² plot, solar water heating, three-car garage.',
        photos: ['1580587771525-78b9dba3b914', '1512917774080-9991f1c4c750', '1600489000022-c2086d79f9d4'],
    },
];

const cloudinaryReady = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
);

async function photoUrl(id) {
    if (!cloudinaryReady) return unsplash(id);
    // A fixed public_id means re-running the seed reuses the same upload.
    const result = await cloudinary.uploader.upload(unsplash(id), {
        folder: 'property-platform/demo',
        public_id: id,
        overwrite: false,
    });
    return result.secure_url;
}

async function upsertAccount({ name, email, password, role }) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return existing;
    return prisma.user.create({
        data: { name, email, role, passwordHash: await bcrypt.hash(password, 10) },
    });
}

async function main() {
    const [owner] = await Promise.all(DEMO_ACCOUNTS.map(upsertAccount));
    console.log(`Demo accounts ready (${DEMO_ACCOUNTS.map((a) => a.email).join(', ')})`);
    console.log(cloudinaryReady ? 'Copying photos to Cloudinary.' : 'Cloudinary not configured: using Unsplash photo links.');

    let added = 0;
    // Oldest first, so the first listing in the file shows first (newest) on the site.
    for (const listing of [...LISTINGS].reverse()) {
        const exists = await prisma.property.findFirst({
            where: { ownerId: owner.id, title: listing.title, deletedAt: null },
        });
        if (exists) continue;

        const urls = [];
        for (const id of listing.photos) urls.push(await photoUrl(id));

        await prisma.property.create({
            data: {
                ownerId: owner.id,
                title: listing.title,
                description: listing.description,
                location: listing.location,
                price: listing.price,
                status: 'PUBLISHED',
                images: { create: urls.map((url) => ({ url })) },
            },
        });
        added += 1;
        console.log(`  + ${listing.title}`);
    }
    console.log(`Done: ${added} listing(s) added, ${LISTINGS.length - added} already there.`);
}

main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());

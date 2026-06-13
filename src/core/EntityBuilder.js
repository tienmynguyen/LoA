import * as THREE from 'three';

/**
 * EntityBuilder
 * Procedurally generates 3D models using basic Three.js geometries
 * without depending on external assets.
 */
export class EntityBuilder {
    /**
     * Create a procedural Hero model (head, torso, limbs, eyes/visor)
     */
    static createHero(heroKey, colorHex = '#60a5fa', radius = 0.5, height = 1.8) {
        const group = new THREE.Group();
        group.name = `hero_group_${heroKey}`;

        // Determine if Garen, Ashe, or Yasuo based on heroKey string
        const isGaren = heroKey.toLowerCase().includes('garen');
        const isAshe = heroKey.toLowerCase().includes('ashe');
        const isYasuo = heroKey.toLowerCase().includes('yasuo');
        const isGoku = heroKey.toLowerCase().includes('goku');
        const isSonTung = heroKey.toLowerCase().includes('sontung');
        const isRonaldo = heroKey.toLowerCase().includes('ronaldo');

        // Common Materials
        const skinMat = new THREE.MeshStandardMaterial({
            color: isAshe ? '#f1e3d3' : ((isYasuo || isSonTung) ? '#ecd2b9' : '#ffdbac'), // Skin tones
            roughness: 0.5,
            metalness: 0.0
        });

        const goldMat = new THREE.MeshStandardMaterial({
            color: '#fbbf24', // Rich gold
            metalness: 0.8,
            roughness: 0.2
        });

        const steelMat = new THREE.MeshStandardMaterial({
            color: '#64748b', // Slate armor steel
            metalness: 0.8,
            roughness: 0.3
        });

        const darkSlateMat = new THREE.MeshStandardMaterial({
            color: '#1e293b',
            roughness: 0.7,
            metalness: 0.1
        });

        const whiteMat = new THREE.MeshStandardMaterial({
            color: '#f8fafc',
            roughness: 0.8
        });

        // 1. Torso & Clothes/Armor
        const torsoGroup = new THREE.Group();
        torsoGroup.position.y = 0.8;
        torsoGroup.userData.baseY = 0.8;
        group.add(torsoGroup);

        let torsoMesh;

        if (isGaren) {
            // Garen: Demacian armor chestplate
            // Inner tunic
            const innerGeo = new THREE.BoxGeometry(0.55, 0.7, 0.45);
            const innerMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.6 }); // Navy blue
            torsoMesh = new THREE.Mesh(innerGeo, innerMat);
            torsoGroup.add(torsoMesh);

            // Front Chestplate
            const chestGeo = new THREE.BoxGeometry(0.58, 0.5, 0.15);
            const chest = new THREE.Mesh(chestGeo, steelMat);
            chest.position.set(0, 0.1, -0.18);
            torsoMesh.add(chest);

            // Back Chestplate
            const backGeo = new THREE.BoxGeometry(0.58, 0.5, 0.15);
            const back = new THREE.Mesh(backGeo, steelMat);
            back.position.set(0, 0.1, 0.18);
            torsoMesh.add(back);

            // Gold Trim collar/shoulders
            const collarGeo = new THREE.BoxGeometry(0.4, 0.1, 0.48);
            const collar = new THREE.Mesh(collarGeo, goldMat);
            collar.position.set(0, 0.31, 0);
            torsoMesh.add(collar);

            // Gold Star Insignia in center
            const starGeo = new THREE.BoxGeometry(0.16, 0.16, 0.04);
            const star = new THREE.Mesh(starGeo, goldMat);
            star.position.set(0, 0.1, -0.27);
            torsoMesh.add(star);

            // Belt & Buckle
            const beltGeo = new THREE.BoxGeometry(0.58, 0.12, 0.48);
            const beltMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 }); // Brown leather
            const belt = new THREE.Mesh(beltGeo, beltMat);
            belt.position.set(0, -0.22, 0);
            torsoMesh.add(belt);

            const buckleGeo = new THREE.BoxGeometry(0.18, 0.16, 0.05);
            const buckle = new THREE.Mesh(buckleGeo, steelMat);
            buckle.position.set(0, 0, -0.25);
            belt.add(buckle);

            // Pauldrons (Double layered wings)
            const pauldronL1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 0.45), goldMat);
            pauldronL1.position.set(-0.45, 0.28, 0);
            const pauldronL2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.42), steelMat);
            pauldronL2.position.set(-0.06, 0.08, 0);
            pauldronL1.add(pauldronL2);

            const pauldronR1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 0.45), goldMat);
            pauldronR1.position.set(0.45, 0.28, 0);
            const pauldronR2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.42), steelMat);
            pauldronR2.position.set(0.06, 0.08, 0);
            pauldronR1.add(pauldronR2);

            torsoMesh.add(pauldronL1, pauldronR1);

        } else if (isAshe) {
            // Ashe: Slate/blue tunic, leather corset, back cape
            const baseGeo = new THREE.BoxGeometry(0.5, 0.7, 0.4);
            const baseMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.8 }); // slate tunic
            torsoMesh = new THREE.Mesh(baseGeo, baseMat);
            torsoGroup.add(torsoMesh);

            // Corset overlay
            const corsetGeo = new THREE.BoxGeometry(0.52, 0.35, 0.42);
            const corsetMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 }); // Dark slate
            const corset = new THREE.Mesh(corsetGeo, corsetMat);
            corset.position.set(0, -0.1, 0);
            torsoMesh.add(corset);

            // Golden chest trim lines
            const trimLGeo = new THREE.BoxGeometry(0.05, 0.36, 0.43);
            const trimL = new THREE.Mesh(trimLGeo, goldMat);
            trimL.position.set(-0.24, 0, 0);
            corset.add(trimL);
            const trimR = trimL.clone();
            trimR.position.set(0.24, 0, 0);
            corset.add(trimR);

            // Fur collar (White box around shoulders)
            const collarGeo = new THREE.BoxGeometry(0.42, 0.12, 0.42);
            const furMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.9 });
            const collar = new THREE.Mesh(collarGeo, furMat);
            collar.position.set(0, 0.32, 0);
            torsoMesh.add(collar);

            // Cape on the back (gently flared out)
            const capeGeo = new THREE.BoxGeometry(0.5, 0.9, 0.04);
            const capeMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.9 }); // Freljord blue
            const cape = new THREE.Mesh(capeGeo, capeMat);
            cape.position.set(0, -0.15, 0.23);
            cape.rotation.x = 0.08; // slightly flared
            torsoMesh.add(cape);

            // Cape gold border
            const capeBorderGeo = new THREE.BoxGeometry(0.52, 0.06, 0.06);
            const capeBorder = new THREE.Mesh(capeBorderGeo, goldMat);
            capeBorder.position.set(0, -0.42, 0);
            cape.add(capeBorder);

        } else if (isYasuo) {
            // Yasuo: Blue/grey crossed kimono, thick rope sash, steel shoulder plate
            const baseGeo = new THREE.BoxGeometry(0.52, 0.7, 0.42);
            const kimonoMat = new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.8 }); // Royal blue robe
            torsoMesh = new THREE.Mesh(baseGeo, kimonoMat);
            torsoGroup.add(torsoMesh);

            // Crossed white collar detail (V neck)
            const collarLGeo = new THREE.BoxGeometry(0.1, 0.35, 0.04);
            const collarL = new THREE.Mesh(collarLGeo, whiteMat);
            collarL.position.set(-0.08, 0.2, -0.22);
            collarL.rotation.z = -0.3;
            torsoMesh.add(collarL);

            const collarR = collarL.clone();
            collarR.position.set(0.08, 0.2, -0.22);
            collarR.rotation.z = 0.3;
            torsoMesh.add(collarR);

            // Shimenawa (Thick rope belt around waist)
            const ropeGroup = new THREE.Group();
            ropeGroup.position.set(0, -0.2, 0);
            torsoMesh.add(ropeGroup);

            const ropeSegmentGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.58, 6);
            ropeSegmentGeo.rotateZ(Math.PI / 2);
            const ropeMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.9 });
            
            const ropeFront = new THREE.Mesh(ropeSegmentGeo, ropeMat);
            ropeFront.position.set(0, 0, -0.22);
            ropeGroup.add(ropeFront);

            const ropeBack = new THREE.Mesh(ropeSegmentGeo, ropeMat);
            ropeBack.position.set(0, 0, 0.22);
            ropeGroup.add(ropeBack);

            // Massive steel plate on LEFT shoulder
            const steelPlateGeo = new THREE.BoxGeometry(0.35, 0.35, 0.48);
            const steelPlate = new THREE.Mesh(steelPlateGeo, steelMat);
            steelPlate.position.set(-0.46, 0.25, 0);
            steelPlate.rotation.z = 0.15;
            torsoMesh.add(steelPlate);

            // Layered shoulder crests (slats)
            const slatGeo = new THREE.BoxGeometry(0.38, 0.08, 0.52);
            const slat1 = new THREE.Mesh(slatGeo, darkSlateMat);
            slat1.position.set(0, 0.1, 0);
            steelPlate.add(slat1);
            const slat2 = slat1.clone();
            slat2.position.set(0, -0.1, 0);
            steelPlate.add(slat2);

        } else if (isGoku) {
            // Goku: Orange Gi torso with blue shirt showing at neck and blue sash belt
            const baseGeo = new THREE.BoxGeometry(0.55, 0.7, 0.42);
            const giMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.7 }); // Orange
            torsoMesh = new THREE.Mesh(baseGeo, giMat);
            torsoGroup.add(torsoMesh);

            // Blue shirt insert (V neck)
            const shirtGeo = new THREE.BoxGeometry(0.25, 0.2, 0.43);
            const blueMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.8 }); // Navy blue
            const shirt = new THREE.Mesh(shirtGeo, blueMat);
            shirt.position.set(0, 0.26, 0);
            torsoMesh.add(shirt);

            // Blue Belt sash
            const beltGeo = new THREE.BoxGeometry(0.57, 0.12, 0.44);
            const belt = new THREE.Mesh(beltGeo, blueMat);
            belt.position.set(0, -0.2, 0);
            torsoMesh.add(belt);

        } else if (isSonTung) {
            // Son Tung: Hot pink cyberpunk jacket
            const baseGeo = new THREE.BoxGeometry(0.52, 0.7, 0.4);
            const jacketMat = new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.5 }); // Hot pink
            torsoMesh = new THREE.Mesh(baseGeo, jacketMat);
            torsoGroup.add(torsoMesh);

            // Neon green collar trim
            const collarGeo = new THREE.BoxGeometry(0.44, 0.08, 0.42);
            const neonGreenMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
            const collar = new THREE.Mesh(collarGeo, neonGreenMat);
            collar.position.set(0, 0.32, 0);
            torsoMesh.add(collar);

            // Neon green stripes on front
            const stripeGeo = new THREE.BoxGeometry(0.06, 0.5, 0.42);
            const stripeL = new THREE.Mesh(stripeGeo, neonGreenMat);
            stripeL.position.set(-0.16, -0.05, 0);
            torsoMesh.add(stripeL);
            const stripeR = stripeL.clone();
            stripeR.position.set(0.16, -0.05, 0);
            torsoMesh.add(stripeR);

        } else if (isRonaldo) {
            // Ronaldo: Red & Green soccer jersey
            const baseGeo = new THREE.BoxGeometry(0.55, 0.7, 0.4);
            const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.6 }); // Red
            torsoMesh = new THREE.Mesh(baseGeo, redMat);
            torsoGroup.add(torsoMesh);

            // Green stripe in middle
            const stripeGeo = new THREE.BoxGeometry(0.18, 0.72, 0.42);
            const greenMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.6 }); // Green
            const stripe = new THREE.Mesh(stripeGeo, greenMat);
            torsoMesh.add(stripe);

            // Yellow number 7 on back
            const numGeo = new THREE.BoxGeometry(0.15, 0.3, 0.05);
            const numMat = new THREE.MeshBasicMaterial({ color: '#facc15' }); // Yellow
            const num = new THREE.Mesh(numGeo, numMat);
            num.position.set(0, 0.1, 0.21);
            torsoMesh.add(num);

        } else {
            // Default Torso
            const baseGeo = new THREE.BoxGeometry(0.6, 0.7, 0.4);
            torsoMesh = new THREE.Mesh(baseGeo, skinMat);
            torsoGroup.add(torsoMesh);
        }

        // 2. Head with detailed Face, Eyes, and Hair
        const headGroup = new THREE.Group();
        headGroup.position.y = 1.4;
        headGroup.userData.baseY = 1.4;
        group.add(headGroup);

        const headMeshGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
        const headMesh = new THREE.Mesh(headMeshGeo, skinMat);
        headGroup.add(headMesh);

        // Eyes (2 small distinct glowing meshes)
        const eyeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.05);
        let eyeColor = '#3b82f6';
        if (isGaren) eyeColor = '#60a5fa'; // Blue eyes
        else if (isAshe) eyeColor = '#22d3ee'; // Icy cyan
        else if (isYasuo) eyeColor = '#e2e8f0'; // Stormy white/grey
        else if (isGoku) eyeColor = '#06b6d4'; // Cyan glowing eyes
        else if (isSonTung) eyeColor = '#10b981'; // Green visor eyes
        else if (isRonaldo) eyeColor = '#facc15'; // Golden eyes

        const eyeMat = new THREE.MeshStandardMaterial({
            color: eyeColor,
            emissive: eyeColor,
            emissiveIntensity: 1.5
        });

        const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
        leftEye.position.set(-0.11, 0.05, -0.23);
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
        rightEye.position.set(0.11, 0.05, -0.23);
        headMesh.add(leftEye, rightEye);

        // Hair & headwear customization
        if (isGaren) {
            // Blonde spiky hair blocks
            const hairColor = '#eab308'; // Gold
            const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.6 });
            
            // Top hair main block
            const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.48), hairMat);
            hairTop.position.set(0, 0.28, 0);
            headMesh.add(hairTop);

            // Front spikes
            const spikeGeo = new THREE.BoxGeometry(0.12, 0.15, 0.12);
            for (let i = 0; i < 3; i++) {
                const spike = new THREE.Mesh(spikeGeo, hairMat);
                spike.position.set(-0.16 + i * 0.16, 0.25, -0.2);
                spike.rotation.x = -0.3;
                headMesh.add(spike);
            }

            // Steel crown / headband protector
            const crownGeo = new THREE.BoxGeometry(0.47, 0.1, 0.47);
            const crown = new THREE.Mesh(crownGeo, steelMat);
            crown.position.set(0, 0.12, 0);
            headMesh.add(crown);

            const crownTrim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.18, 0.08), goldMat);
            crownTrim.position.set(0, 0.08, -0.22);
            crown.add(crownTrim);

        } else if (isAshe) {
            // White spiky hair & deep blue hood
            const hairMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });
            
            // Left hair lock framing face
            const lockL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.12), hairMat);
            lockL.position.set(-0.22, -0.05, -0.2);
            headMesh.add(lockL);

            // Right hair lock framing face
            const lockR = lockL.clone();
            lockR.position.set(0.22, -0.05, -0.2);
            headMesh.add(lockR);

            // Front bangs
            const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.1), hairMat);
            bangs.position.set(0, 0.21, -0.21);
            headMesh.add(bangs);

            // Blue Archer Hood covering back/sides
            const hoodMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.9 }); // blue hood
            const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.35), hoodMat);
            hoodBack.position.set(0, 0.04, 0.11);
            headMesh.add(hoodBack);

            const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.52), hoodMat);
            hoodTop.position.set(0, 0.27, 0.02);
            headMesh.add(hoodTop);

            // Gold trim line on hood
            const hoodTrim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.06), goldMat);
            hoodTrim.position.set(0, 0.22, -0.23);
            headMesh.add(hoodTrim);

        } else if (isYasuo) {
            // Yasuo: forehead band and massive spiky ponytail
            const hairColor = '#334155'; // Dark blue/grey hair
            const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8 });

            // Forehead headband
            const bandGeo = new THREE.BoxGeometry(0.48, 0.1, 0.48);
            const bandMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 }); // navy band
            const band = new THREE.Mesh(bandGeo, bandMat);
            band.position.set(0, 0.12, 0);
            headMesh.add(band);

            // Hair base volume (spikes on head)
            const hairGeo = new THREE.BoxGeometry(0.48, 0.2, 0.48);
            const hairBase = new THREE.Mesh(hairGeo, hairMat);
            hairBase.position.set(0, 0.22, 0.05);
            headMesh.add(hairBase);

            // 3 front hair spikes
            const spikeGeo = new THREE.BoxGeometry(0.1, 0.2, 0.1);
            for (let i = 0; i < 3; i++) {
                const spike = new THREE.Mesh(spikeGeo, hairMat);
                spike.position.set(-0.15 + i * 0.15, 0.24, -0.18);
                spike.rotation.x = -0.4;
                spike.rotation.y = (i - 1) * 0.2;
                headMesh.add(spike);
            }

            // Ponytail: multiple spikes going up and backward
            const ponyGroup = new THREE.Group();
            ponyGroup.position.set(0, 0.2, 0.25);
            headMesh.add(ponyGroup);

            // Ponytail band (red/gold tie)
            const tie = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), goldMat);
            ponyGroup.add(tie);

            const spike1 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.6, 4), hairMat);
            spike1.position.set(0, 0.3, 0.2);
            spike1.rotation.x = Math.PI / 4;
            ponyGroup.add(spike1);

            const spike2 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.5, 4), hairMat);
            spike2.position.set(-0.06, 0.22, 0.15);
            spike2.rotation.x = Math.PI / 3.5;
            spike2.rotation.z = 0.1;
            ponyGroup.add(spike2);

            const spike3 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.5, 4), hairMat);
            spike3.position.set(0.06, 0.22, 0.15);
            spike3.rotation.x = Math.PI / 3.5;
            spike3.rotation.z = -0.1;
            ponyGroup.add(spike3);
        } else if (isGoku) {
            // Goku: Super Saiyan spiky yellow hair!
            const hairColor = '#facc15';
            const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.6 });
            
            // Multiple spikes pointing up and out
            for (let i = 0; i < 7; i++) {
                const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 4), hairMat);
                spike.position.set(
                    (Math.random() - 0.5) * 0.4,
                    0.25 + Math.random() * 0.15,
                    (Math.random() - 0.5) * 0.3
                );
                spike.rotation.x = (Math.random() - 0.3) * 0.6;
                spike.rotation.y = Math.random() * Math.PI;
                spike.rotation.z = (Math.random() - 0.5) * 0.8;
                headMesh.add(spike);
            }

        } else if (isSonTung) {
            // Son Tung: Silver popstar/cyber hair with a cool cyber visor
            const hairColor = '#cbd5e1';
            const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.5 });
            
            // Sleek hair block
            const hairBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.15, 0.48), hairMat);
            hairBase.position.set(0, 0.24, 0);
            headMesh.add(hairBase);

            // Side sweep bangs
            const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.12), hairMat);
            bangs.position.set(0.05, 0.18, -0.2);
            bangs.rotation.z = -0.15;
            headMesh.add(bangs);

            // Green glowing visor strip
            const visorGeo = new THREE.BoxGeometry(0.47, 0.08, 0.12);
            const visorMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
            const visor = new THREE.Mesh(visorGeo, visorMat);
            visor.position.set(0, 0.05, -0.2);
            headMesh.add(visor);

        } else if (isRonaldo) {
            // Ronaldo: Athletic neat black hair and white headband
            const hairMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.8 });
            const hairBase = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.18, 0.47), hairMat);
            hairBase.position.set(0, 0.24, 0);
            headMesh.add(hairBase);

            // White sweatband/headband
            const bandGeo = new THREE.BoxGeometry(0.47, 0.06, 0.47);
            const bandMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
            const band = new THREE.Mesh(bandGeo, bandMat);
            band.position.set(0, 0.12, 0);
            headMesh.add(band);
        }

        // 3. Legs (Anatomy & Clothes/Armor)
        const legMat = new THREE.MeshStandardMaterial({
            color: isGaren ? '#1e3a8a' : (isAshe ? '#0f172a' : (isYasuo ? '#1e293b' : (isGoku ? '#ea580c' : (isSonTung ? '#1e1b4b' : '#1e293b')))), // Pants color
            roughness: 0.6
        });

        // Left Leg
        const leftLegPivot = new THREE.Group();
        leftLegPivot.position.set(-0.22, 0.45, 0);
        group.add(leftLegPivot);

        const leftLegGeo = new THREE.BoxGeometry(0.18, 0.45, 0.18);
        const leftLegMesh = new THREE.Mesh(leftLegGeo, legMat);
        leftLegMesh.castShadow = true;
        leftLegMesh.position.y = -0.225;
        leftLegPivot.add(leftLegMesh);

        // Right Leg
        const rightLegPivot = new THREE.Group();
        rightLegPivot.position.set(0.22, 0.45, 0);
        group.add(rightLegPivot);

        const rightLegMesh = new THREE.Mesh(leftLegGeo, legMat);
        rightLegMesh.castShadow = true;
        rightLegMesh.position.y = -0.225;
        rightLegPivot.add(rightLegMesh);

        // Legs/Pants detail (Armor/Boots/Bandages)
        if (isGaren) {
            // Massive gold/steel boots
            const bootGeo = new THREE.BoxGeometry(0.24, 0.24, 0.3);
            
            const leftBoot = new THREE.Mesh(bootGeo, goldMat);
            leftBoot.position.set(0, -0.2, -0.04);
            leftLegMesh.add(leftBoot);

            const rightBoot = new THREE.Mesh(bootGeo, goldMat);
            rightBoot.position.set(0, -0.2, -0.04);
            rightLegMesh.add(rightBoot);

            // Steel knee plates
            const kneeGeo = new THREE.BoxGeometry(0.22, 0.12, 0.22);
            const kneeL = new THREE.Mesh(kneeGeo, steelMat);
            kneeL.position.set(0, 0.05, -0.02);
            leftLegMesh.add(kneeL);

            const kneeR = kneeL.clone();
            rightLegMesh.add(kneeR);

        } else if (isAshe) {
            // Calf-high leather boots with fur collar
            const bootMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 });
            const bootGeo = new THREE.BoxGeometry(0.2, 0.28, 0.24);

            const leftBoot = new THREE.Mesh(bootGeo, bootMat);
            leftBoot.position.set(0, -0.15, -0.02);
            leftLegMesh.add(leftBoot);

            const rightBoot = new THREE.Mesh(bootGeo, bootMat);
            rightBoot.position.set(0, -0.15, -0.02);
            rightLegMesh.add(rightBoot);

            // Cyan trim on top of boots
            const bootTrimGeo = new THREE.BoxGeometry(0.22, 0.04, 0.22);
            const bootTrimMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
            
            const trimL = new THREE.Mesh(bootTrimGeo, bootTrimMat);
            trimL.position.set(0, 0.15, 0);
            leftBoot.add(trimL);

            const trimR = trimL.clone();
            rightBoot.add(trimR);

        } else if (isYasuo) {
            // Wide samurai hakama pants, white leg bandages, straw sandals
            // Inflate pants mesh
            leftLegMesh.scale.set(1.4, 1.0, 1.4);
            rightLegMesh.scale.set(1.4, 1.0, 1.4);

            // Anklet bandages (white blocks at bottom of pants)
            const bandageGeo = new THREE.BoxGeometry(0.16, 0.12, 0.16);
            const bandageL = new THREE.Mesh(bandageGeo, whiteMat);
            bandageL.position.set(0, -0.2, 0);
            leftLegPivot.add(bandageL);

            const bandageR = bandageL.clone();
            rightLegPivot.add(bandageR);

            // Straw sandals (brown feet)
            const sandalGeo = new THREE.BoxGeometry(0.18, 0.06, 0.26);
            const sandalMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.9 }); // brown straw
            
            const sandalL = new THREE.Mesh(sandalGeo, sandalMat);
            sandalL.position.set(0, -0.09, -0.05);
            bandageL.add(sandalL);

            const sandalR = sandalL.clone();
            bandageR.add(sandalR);
        } else if (isGoku) {
            // Goku: dark blue boots with yellow trim
            const bootGeo = new THREE.BoxGeometry(0.2, 0.22, 0.26);
            const bootMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.7 });
            const trimMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });

            const bootL = new THREE.Mesh(bootGeo, bootMat);
            bootL.position.set(0, -0.16, -0.02);
            leftLegMesh.add(bootL);
            const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.28), trimMat);
            trimL.position.set(0, 0.11, 0);
            bootL.add(trimL);

            const bootR = bootL.clone();
            rightLegMesh.add(bootR);

        } else if (isSonTung) {
            // Son Tung: High-tech purple cyber-sneakers
            const bootGeo = new THREE.BoxGeometry(0.22, 0.22, 0.28);
            const bootMat = new THREE.MeshStandardMaterial({ color: '#4c1d95', roughness: 0.5 });
            const soleMat = new THREE.MeshBasicMaterial({ color: '#ec4899' }); // pink glowing soles

            const bootL = new THREE.Mesh(bootGeo, bootMat);
            bootL.position.set(0, -0.16, -0.02);
            leftLegMesh.add(bootL);
            const soleL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.3), soleMat);
            soleL.position.set(0, -0.11, 0);
            bootL.add(soleL);

            const bootR = bootL.clone();
            rightLegMesh.add(bootR);

        } else if (isRonaldo) {
            // Ronaldo: Green/white cleats
            const bootGeo = new THREE.BoxGeometry(0.22, 0.18, 0.32);
            const bootMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
            const greenMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.6 });

            const bootL = new THREE.Mesh(bootGeo, bootMat);
            bootL.position.set(0, -0.16, -0.04);
            leftLegMesh.add(bootL);

            // Green swoosh/stripes on side
            const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.1), greenMat);
            stripeL.position.set(0.08, 0, 0);
            bootL.add(stripeL);

            const bootR = bootL.clone();
            rightLegMesh.add(bootR);
        }

        // 4. Arms (Anatomy & Gloves/Gauntlets)
        const armColorMat = new THREE.MeshStandardMaterial({
            color: isGaren ? '#1e3a8a' : (isAshe ? '#0f172a' : (isYasuo ? '#3b82f6' : (isGoku ? '#ea580c' : (isSonTung ? '#ec4899' : '#dc2626')))), // Sleeve color
            roughness: 0.6
        });

        // Left Arm
        const leftArmPivot = new THREE.Group();
        leftArmPivot.position.set(-0.42, 1.05, 0);
        group.add(leftArmPivot);

        const leftArmGeo = new THREE.BoxGeometry(0.15, 0.45, 0.15);
        const leftArmMesh = new THREE.Mesh(leftArmGeo, armColorMat);
        leftArmMesh.castShadow = true;
        leftArmMesh.position.y = -0.225;
        leftArmPivot.add(leftArmMesh);

        // Right Arm (Weapon Arm)
        const rightArmPivot = new THREE.Group();
        rightArmPivot.position.set(0.42, 1.05, 0);
        group.add(rightArmPivot);

        const rightArmMesh = new THREE.Mesh(leftArmGeo, armColorMat);
        rightArmMesh.castShadow = true;
        rightArmMesh.position.y = -0.225;
        rightArmPivot.add(rightArmMesh);

        // Arm details (Gauntlets, gloves, wraps)
        if (isGaren) {
            // Heavy gold gauntlets on forearms
            const gauntletGeo = new THREE.BoxGeometry(0.18, 0.25, 0.18);
            
            const leftGauntlet = new THREE.Mesh(gauntletGeo, goldMat);
            leftGauntlet.position.set(0, -0.12, 0);
            leftArmMesh.add(leftGauntlet);

            const rightGauntlet = new THREE.Mesh(gauntletGeo, goldMat);
            rightGauntlet.position.set(0, -0.12, 0);
            rightArmMesh.add(rightGauntlet);

        } else if (isAshe) {
            // Archer gloves and gold wrist bracers
            const gloveGeo = new THREE.BoxGeometry(0.17, 0.18, 0.17);
            const gloveMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 }); // dark glove
            
            const leftGlove = new THREE.Mesh(gloveGeo, gloveMat);
            leftGlove.position.set(0, -0.15, 0);
            leftArmMesh.add(leftGlove);

            const rightGlove = new THREE.Mesh(gloveGeo, gloveMat);
            rightGlove.position.set(0, -0.15, 0);
            rightArmMesh.add(rightGlove);

            // Golden arm rings
            const ringGeo = new THREE.BoxGeometry(0.18, 0.05, 0.18);
            const ringL = new THREE.Mesh(ringGeo, goldMat);
            ringL.position.set(0, 0.05, 0);
            leftArmMesh.add(ringL);

            const ringR = ringL.clone();
            rightArmMesh.add(ringR);

        } else if (isYasuo) {
            // Right arm wrapped in bandages (white wraps), left arm has iron armor under pauldron
            const wrapGeo = new THREE.BoxGeometry(0.16, 0.3, 0.16);
            const wrap = new THREE.Mesh(wrapGeo, whiteMat);
            wrap.position.set(0, -0.1, 0);
            rightArmMesh.add(wrap);

            const ironGuardGeo = new THREE.BoxGeometry(0.18, 0.28, 0.18);
            const ironGuard = new THREE.Mesh(ironGuardGeo, steelMat);
            ironGuard.position.set(0, -0.1, 0);
            leftArmMesh.add(ironGuard);
        } else if (isGoku) {
            // Blue wristbands
            const wrapGeo = new THREE.BoxGeometry(0.18, 0.1, 0.18);
            const wrapMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8' });
            
            const wrapL = new THREE.Mesh(wrapGeo, wrapMat);
            wrapL.position.set(0, -0.15, 0);
            leftArmMesh.add(wrapL);

            const wrapR = wrapL.clone();
            rightArmMesh.add(wrapR);

        } else if (isSonTung) {
            // Silver bracelets
            const braceletGeo = new THREE.BoxGeometry(0.17, 0.08, 0.17);
            const braceletMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.8 });
            
            const bL = new THREE.Mesh(braceletGeo, braceletMat);
            bL.position.set(0, -0.15, 0);
            leftArmMesh.add(bL);

            const bR = bL.clone();
            rightArmMesh.add(bR);

        } else if (isRonaldo) {
            // White wrist sweatbands
            const sweatGeo = new THREE.BoxGeometry(0.17, 0.12, 0.17);
            const sweatMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
            
            const sL = new THREE.Mesh(sweatGeo, sweatMat);
            sL.position.set(0, -0.15, 0);
            leftArmMesh.add(sL);

            const sR = sL.clone();
            rightArmMesh.add(sR);
        }

        // 5. Weapons and Equipment
        if (isGaren) {
            // Massive Demacian Greatsword in Right Arm
            const hiltMat = new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.9, roughness: 0.1 }); // Gold
            const bladeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.1 }); // Silver
            
            const swordHiltGeo = new THREE.BoxGeometry(0.08, 0.25, 0.08);
            const swordHilt = new THREE.Mesh(swordHiltGeo, hiltMat);
            swordHilt.position.set(0, -0.3, -0.15);
            swordHilt.rotation.x = -Math.PI / 2;
            rightArmMesh.add(swordHilt);

            // Wide crossguard
            const guardGeo = new THREE.BoxGeometry(0.38, 0.06, 0.1);
            const guard = new THREE.Mesh(guardGeo, hiltMat);
            guard.position.set(0, 0.13, 0);
            swordHilt.add(guard);

            // Massive silver blade
            const swordBladeGeo = new THREE.BoxGeometry(0.06, 1.1, 0.24);
            const swordBlade = new THREE.Mesh(swordBladeGeo, bladeMat);
            swordBlade.position.set(0, 0.68, 0);
            swordHilt.add(swordBlade);
            
            // Golden center runner on blade
            const runnerGeo = new THREE.BoxGeometry(0.08, 0.8, 0.06);
            const runner = new THREE.Mesh(runnerGeo, hiltMat);
            runner.position.set(0, 0, 0);
            swordBlade.add(runner);

        } else if (isAshe) {
            // Ice Bow in Left Arm
            const iceMat = new THREE.MeshStandardMaterial({
                color: '#22d3ee',
                emissive: '#0891b2',
                emissiveIntensity: 1.0,
                transparent: true,
                opacity: 0.8,
                roughness: 0.1
            });
            
            const bowGroup = new THREE.Group();
            bowGroup.name = 'ashe_ice_bow';
            bowGroup.position.set(-0.1, -0.3, -0.2);
            bowGroup.rotation.x = -Math.PI / 6;
            leftArmMesh.add(bowGroup);
            
            // Grip
            const gripGeo = new THREE.BoxGeometry(0.08, 0.2, 0.08);
            const grip = new THREE.Mesh(gripGeo, iceMat);
            bowGroup.add(grip);
            
            // Upper limb (curving out)
            const upperLimbGeo = new THREE.BoxGeometry(0.06, 0.65, 0.06);
            const upperLimb = new THREE.Mesh(upperLimbGeo, iceMat);
            upperLimb.position.set(0, 0.38, -0.15);
            upperLimb.rotation.z = -0.35;
            upperLimb.rotation.x = -0.2;
            bowGroup.add(upperLimb);
            
            // Lower limb (curving out)
            const lowerLimb = upperLimb.clone();
            lowerLimb.position.set(0, -0.38, -0.15);
            lowerLimb.rotation.z = 0.35;
            lowerLimb.rotation.x = 0.2;
            bowGroup.add(lowerLimb);
            
            // Bow string (thin white representation)
            const stringGeo = new THREE.CylinderGeometry(0.005, 0.005, 1.2, 4);
            const stringMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.7 });
            const stringMesh = new THREE.Mesh(stringGeo, stringMat);
            stringMesh.position.set(0, 0, -0.42);
            bowGroup.add(stringMesh);

        } else if (isYasuo) {
            // Slender Katana in Right Arm
            const steelBladeMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', metalness: 0.95, roughness: 0.05 });
            const handleMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.7 });
            const tsubaMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.8 }); // gold guard
            
            const swordHiltGeo = new THREE.BoxGeometry(0.04, 0.28, 0.04);
            const swordHilt = new THREE.Mesh(swordHiltGeo, handleMat);
            swordHilt.position.set(0, -0.3, -0.15);
            swordHilt.rotation.x = -Math.PI / 2;
            rightArmMesh.add(swordHilt);

            // Circular Guard (Tsuba)
            const tsubaGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.02, 8);
            const tsuba = new THREE.Mesh(tsubaGeo, tsubaMat);
            tsuba.position.set(0, 0.15, 0);
            tsuba.rotation.x = Math.PI / 2;
            swordHilt.add(tsuba);

            // Thin, curved katana blade
            const swordBladeGeo = new THREE.BoxGeometry(0.02, 1.0, 0.07);
            const swordBlade = new THREE.Mesh(swordBladeGeo, steelBladeMat);
            swordBlade.position.set(0, 0.64, -0.02);
            swordBlade.rotation.z = -0.02;
            swordHilt.add(swordBlade);

        } else if (isGoku) {
            // Goku fights bare-handed. No weapon. Just orange boxing fists for visual.
            const fistGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
            const fistMat = new THREE.MeshStandardMaterial({ color: '#ffdbac' });
            const fistL = new THREE.Mesh(fistGeo, fistMat);
            fistL.position.set(0, -0.28, 0);
            leftArmMesh.add(fistL);

            const fistR = fistL.clone();
            rightArmMesh.add(fistR);

        } else if (isSonTung) {
            // Cyber microphone laser saber in Right Arm
            const micMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.8 });
            const handleGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8);
            const handle = new THREE.Mesh(handleGeo, micMat);
            handle.position.set(0, -0.3, -0.15);
            handle.rotation.x = -Math.PI / 2;
            rightArmMesh.add(handle);

            // Glowing hot pink mic ball/crystal
            const crystalMat = new THREE.MeshBasicMaterial({ color: '#ec4899' });
            const crystalGeo = new THREE.SphereGeometry(0.12, 8, 8);
            const crystal = new THREE.Mesh(crystalGeo, crystalMat);
            crystal.position.set(0, 0.18, 0);
            handle.add(crystal);

        } else if (isRonaldo) {
            // Ronaldo has a soccer ball in right arm
            const ballGeo = new THREE.SphereGeometry(0.28, 8, 8);
            const ballMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.8, roughness: 0.2 });
            const ball = new THREE.Mesh(ballGeo, ballMat);
            ball.position.set(0, -0.3, -0.15);
            rightArmMesh.add(ball);

        } else {
            // Default generic sword
            const swordHiltGeo = new THREE.BoxGeometry(0.06, 0.15, 0.06);
            const swordHilt = new THREE.Mesh(swordHiltGeo, whiteMat);
            swordHilt.position.set(0, -0.3, -0.15);
            swordHilt.rotation.x = -Math.PI / 2;
            rightArmMesh.add(swordHilt);

            const swordBladeGeo = new THREE.BoxGeometry(0.04, 0.8, 0.12);
            const swordBladeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8, roughness: 0.2 });
            const swordBlade = new THREE.Mesh(swordBladeGeo, swordBladeMat);
            swordBlade.position.set(0, 0.45, 0);
            swordHilt.add(swordBlade);
        }

        // Save limb references for animator
        group.userData.limbs = {
            torso: torsoGroup,
            head: headGroup,
            leftLeg: leftLegPivot,
            rightLeg: rightLegPivot,
            leftArm: leftArmPivot,
            rightArm: rightArmPivot
        };
        group.userData.isProcedural = true;
        group.userData.entityKey = heroKey;

        return group;
    }

    /**
     * Create a procedural Minion model (smaller, cute, with sword and shield)
     */
    static createMinion(team, colorHex = '#60a5fa') {
        const group = new THREE.Group();
        group.name = `minion_group_${team}`;

        const isBlue = team === 'BLUE';
        const visorColor = isBlue ? '#3b82f6' : '#ef4444';

        // Materials
        const minionMat = new THREE.MeshStandardMaterial({
            color: colorHex, // Main tunic color
            roughness: 0.5,
            metalness: 0.2
        });
        const steelMat = new THREE.MeshStandardMaterial({
            color: '#64748b', // Armor steel
            metalness: 0.8,
            roughness: 0.3
        });
        const goldMat = new THREE.MeshStandardMaterial({
            color: '#eab308',
            metalness: 0.8,
            roughness: 0.2
        });
        const shieldMat = new THREE.MeshStandardMaterial({
            color: '#475569',
            metalness: 0.7,
            roughness: 0.3
        });
        const bladeMat = new THREE.MeshStandardMaterial({
            color: '#94a3b8',
            metalness: 0.9,
            roughness: 0.1
        });
        const eyeMat = new THREE.MeshBasicMaterial({
            color: visorColor
        });

        // 1. Torso (Tunic + Steel Chestplate)
        const torsoGeo = new THREE.BoxGeometry(0.4, 0.5, 0.35);
        const torso = new THREE.Mesh(torsoGeo, minionMat);
        torso.castShadow = true;
        torso.receiveShadow = true;
        torso.position.y = 0.4;
        torso.userData.baseY = 0.4;
        group.add(torso);

        // Add a steel chestplate overlay
        const chestGeo = new THREE.BoxGeometry(0.42, 0.3, 0.15);
        const chestplate = new THREE.Mesh(chestGeo, steelMat);
        chestplate.position.set(0, 0.05, -0.12);
        torso.add(chestplate);

        // Gold chest trim
        const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.05), goldMat);
        chestTrim.position.set(0, 0.05, -0.09);
        chestplate.add(chestTrim);

        // 2. Head (Helmet + glowing visor)
        const headGeo = new THREE.SphereGeometry(0.24, 12, 12);
        const head = new THREE.Mesh(headGeo, minionMat);
        head.castShadow = true;
        head.position.y = 0.75;
        head.userData.baseY = 0.75;
        group.add(head);

        // Steel helmet cover
        const helmetGeo = new THREE.SphereGeometry(0.25, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2); // Half-sphere
        const helmet = new THREE.Mesh(helmetGeo, steelMat);
        helmet.position.y = 0.04;
        head.add(helmet);

        // Helmet spiky crest (Gold spike)
        const helmetSpike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.15, 4), goldMat);
        helmetSpike.position.y = 0.28;
        head.add(helmetSpike);

        // Glowing visor eye
        const eyeGeo = new THREE.BoxGeometry(0.3, 0.08, 0.1);
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(0, 0.02, -0.2);
        head.add(eye);

        // 3. Legs + Steel boots
        const leftLegPivot = new THREE.Group();
        leftLegPivot.position.set(-0.15, 0.2, 0);
        const legGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.2, 8);
        const leftLeg = new THREE.Mesh(legGeo, minionMat);
        leftLeg.position.y = -0.1;
        leftLegPivot.add(leftLeg);
        group.add(leftLegPivot);

        const rightLegPivot = new THREE.Group();
        rightLegPivot.position.set(0.15, 0.2, 0);
        const rightLeg = new THREE.Mesh(legGeo, minionMat);
        rightLeg.position.y = -0.1;
        rightLegPivot.add(rightLeg);
        group.add(rightLegPivot);

        // Steel boots
        const bootGeo = new THREE.BoxGeometry(0.08, 0.08, 0.14);
        const leftBoot = new THREE.Mesh(bootGeo, steelMat);
        leftBoot.position.set(0, -0.22, -0.02);
        leftLegPivot.add(leftBoot);

        const rightBoot = leftBoot.clone();
        rightLegPivot.add(rightBoot);

        // 4. Left Arm (Holds shield) + Shoulder pad
        const leftArmPivot = new THREE.Group();
        leftArmPivot.position.set(-0.25, 0.55, 0);
        const armGeo = new THREE.CylinderGeometry(0.05, 0.04, 0.25, 8);
        const leftArm = new THREE.Mesh(armGeo, minionMat);
        leftArm.position.y = -0.125;
        leftArmPivot.add(leftArm);
        group.add(leftArmPivot);

        // Steel shoulder pauldron
        const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), steelMat);
        pauldronL.position.set(-0.02, 0.1, 0);
        leftArm.add(pauldronL);

        // Shield with golden rim and team colored emblem
        const shieldGeo = new THREE.BoxGeometry(0.1, 0.38, 0.28);
        const shield = new THREE.Mesh(shieldGeo, shieldMat);
        shield.position.set(-0.08, -0.1, -0.05);
        leftArm.add(shield);

        const shieldBorder = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.4, 0.3), goldMat);
        shieldBorder.position.set(0, 0, 0);
        shieldBorder.scale.set(1.02, 1.02, 1.02);
        shield.add(shieldBorder);

        const shieldEmblem = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.14), minionMat);
        shieldEmblem.position.set(-0.06, 0, 0);
        shield.add(shieldEmblem);

        // 5. Right Arm (Holds sword) + Shoulder pad
        const rightArmPivot = new THREE.Group();
        rightArmPivot.position.set(0.25, 0.55, 0);
        const rightArm = new THREE.Mesh(armGeo, minionMat);
        rightArm.position.y = -0.125;
        rightArmPivot.add(rightArm);
        group.add(rightArmPivot);

        const pauldronR = pauldronL.clone();
        pauldronR.position.set(0.02, 0.1, 0);
        rightArm.add(pauldronR);

        // Sword with golden crossguard and hilt
        const swordHiltGeo = new THREE.BoxGeometry(0.04, 0.1, 0.04);
        const swordHilt = new THREE.Mesh(swordHiltGeo, goldMat);
        swordHilt.position.set(0.05, -0.15, -0.05);
        swordHilt.rotation.x = -Math.PI / 2.5;
        rightArm.add(swordHilt);

        // Crossguard
        const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.04), goldMat);
        crossguard.position.y = 0.05;
        swordHilt.add(crossguard);

        const swordBladeGeo = new THREE.BoxGeometry(0.03, 0.38, 0.07);
        const swordBlade = new THREE.Mesh(swordBladeGeo, bladeMat);
        swordBlade.position.set(0, 0.22, 0);
        swordHilt.add(swordBlade);

        // Save limb references
        group.userData.limbs = {
            torso,
            head,
            leftLeg: leftLegPivot,
            rightLeg: rightLegPivot,
            leftArm: leftArmPivot,
            rightArm: rightArmPivot
        };
        group.userData.isProcedural = true;
        group.userData.entityKey = 'minion';

        return group;
    }

    /**
     * Create a procedural Dragon Boss model (large body, tail, flapping wings, horns)
     */
    static createBoss() {
        const group = new THREE.Group();
        group.name = 'boss_dragon_group';

        const scale = 1.8; // Boss is large!
        const dragonMat = new THREE.MeshStandardMaterial({
            color: '#4c0519', // Deep crimson dragon scales
            roughness: 0.6,
            metalness: 0.3
        });
        const bellyMat = new THREE.MeshStandardMaterial({
            color: '#fb923c', // Orange belly plates
            emissive: '#f97316',
            emissiveIntensity: 0.3,
            roughness: 0.5,
            metalness: 0.1
        });
        const hornMat = new THREE.MeshStandardMaterial({
            color: '#111827', // Obsidian horns
            roughness: 0.2,
            metalness: 0.8
        });
        const eyeMat = new THREE.MeshBasicMaterial({
            color: '#fde047' // Glowing yellow eyes
        });
        const wingMembraneMat = new THREE.MeshStandardMaterial({
            color: '#ea580c', // Bright orange membrane
            emissive: '#ea580c',
            emissiveIntensity: 0.6,
            roughness: 0.4,
            metalness: 0.1
        });
        const spikeMat = new THREE.MeshStandardMaterial({
            color: '#1f2937', // Charcoal spikes
            roughness: 0.5
        });

        // 1. Torso (Large robust chest box)
        const torsoGeo = new THREE.BoxGeometry(0.8 * scale, 0.9 * scale, 0.7 * scale);
        const torso = new THREE.Mesh(torsoGeo, dragonMat);
        torso.castShadow = true;
        torso.receiveShadow = true;
        torso.position.y = 1.0;
        torso.userData.baseY = 1.0;
        group.add(torso);

        // Orange belly plate
        const bellyGeo = new THREE.BoxGeometry(0.5 * scale, 0.75 * scale, 0.15 * scale);
        const belly = new THREE.Mesh(bellyGeo, bellyMat);
        belly.position.set(0, 0, -0.32 * scale);
        torso.add(belly);

        // Spine spikes on the back
        const spineSpikeGeo = new THREE.ConeGeometry(0.06 * scale, 0.2 * scale, 4);
        spineSpikeGeo.rotateX(-Math.PI / 2);
        for (let i = 0; i < 4; i++) {
            const spike = new THREE.Mesh(spineSpikeGeo, spikeMat);
            spike.position.set(0, (0.3 - i * 0.2) * scale, 0.36 * scale);
            torso.add(spike);
        }

        // 2. Head (Large snouted head)
        const headGeo = new THREE.BoxGeometry(0.5 * scale, 0.4 * scale, 0.6 * scale);
        const head = new THREE.Mesh(headGeo, dragonMat);
        head.castShadow = true;
        head.position.set(0, 0.7 * scale, -0.3 * scale);
        head.userData.baseY = 0.7 * scale;
        torso.add(head);

        // Lower jaw/snout plate
        const snoutGeo = new THREE.BoxGeometry(0.4 * scale, 0.15 * scale, 0.4 * scale);
        const snout = new THREE.Mesh(snoutGeo, bellyMat);
        snout.position.set(0, -0.15 * scale, -0.15 * scale);
        head.add(snout);

        // Eyes
        const leftEyeGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
        const leftEye = new THREE.Mesh(leftEyeGeo, eyeMat);
        leftEye.position.set(-0.23 * scale, 0.08 * scale, -0.26 * scale);
        const rightEye = new THREE.Mesh(leftEyeGeo, eyeMat);
        rightEye.position.set(0.23 * scale, 0.08 * scale, -0.26 * scale);
        head.add(leftEye, rightEye);

        // Horns (Large double curving horns)
        const hornGeo = new THREE.ConeGeometry(0.08 * scale, 0.45 * scale, 4);
        const leftHorn = new THREE.Mesh(hornGeo, hornMat);
        leftHorn.position.set(-0.16 * scale, 0.3 * scale, 0.1 * scale);
        leftHorn.rotation.z = -0.4;
        leftHorn.rotation.x = -0.3;

        const rightHorn = new THREE.Mesh(hornGeo, hornMat);
        rightHorn.position.set(0.16 * scale, 0.3 * scale, 0.1 * scale);
        rightHorn.rotation.z = 0.4;
        rightHorn.rotation.x = -0.3;
        head.add(leftHorn, rightHorn);

        // 3. Stubby Dragon Legs with black talons
        const leftLegPivot = new THREE.Group();
        leftLegPivot.position.set(-0.35 * scale, -0.4 * scale, 0);
        const legGeo = new THREE.BoxGeometry(0.24 * scale, 0.5 * scale, 0.24 * scale);
        const leftLeg = new THREE.Mesh(legGeo, dragonMat);
        leftLeg.castShadow = true;
        leftLeg.position.y = -0.25 * scale;
        leftLegPivot.add(leftLeg);
        torso.add(leftLegPivot);

        const rightLegPivot = new THREE.Group();
        rightLegPivot.position.set(0.35 * scale, -0.4 * scale, 0);
        const rightLeg = new THREE.Mesh(legGeo, dragonMat);
        rightLeg.castShadow = true;
        rightLeg.position.y = -0.25 * scale;
        rightLegPivot.add(rightLeg);
        torso.add(rightLegPivot);

        // Talons / claws
        const clawGeo = new THREE.BoxGeometry(0.08 * scale, 0.08 * scale, 0.12 * scale);
        for (let i = 0; i < 2; i++) {
            const lClaw = new THREE.Mesh(clawGeo, hornMat);
            lClaw.position.set((-0.06 + i * 0.12) * scale, -0.25 * scale, -0.12 * scale);
            leftLeg.add(lClaw);

            const rClaw = lClaw.clone();
            rightLeg.add(rClaw);
        }

        // 4. Large Flapping Wings with Bone and Membrane
        const leftWingPivot = new THREE.Group();
        leftWingPivot.position.set(-0.4 * scale, 0.3 * scale, 0.2 * scale);
        torso.add(leftWingPivot);

        // Wing Bone (main structural box)
        const wingBoneGeo = new THREE.BoxGeometry(1.0 * scale, 0.08 * scale, 0.08 * scale);
        const leftWingBone = new THREE.Mesh(wingBoneGeo, dragonMat);
        leftWingBone.position.x = -0.5 * scale;
        leftWingPivot.add(leftWingBone);

        // Wing Membrane
        const wingMembraneGeo = new THREE.BoxGeometry(0.9 * scale, 0.02 * scale, 0.48 * scale);
        const leftWingMembrane = new THREE.Mesh(wingMembraneGeo, wingMembraneMat);
        leftWingMembrane.position.set(-0.45 * scale, 0, 0.25 * scale);
        leftWingPivot.add(leftWingMembrane);

        const rightWingPivot = new THREE.Group();
        rightWingPivot.position.set(0.4 * scale, 0.3 * scale, 0.2 * scale);
        torso.add(rightWingPivot);

        const rightWingBone = new THREE.Mesh(wingBoneGeo, dragonMat);
        rightWingBone.position.x = 0.5 * scale;
        rightWingPivot.add(rightWingBone);

        const rightWingMembrane = new THREE.Mesh(wingMembraneGeo, wingMembraneMat);
        rightWingMembrane.position.set(0.45 * scale, 0, 0.25 * scale);
        rightWingPivot.add(rightWingMembrane);

        // 5. Tail with spike on tip
        const tailGeo = new THREE.CylinderGeometry(0.06 * scale, 0.04 * scale, 0.8 * scale, 8);
        const tail = new THREE.Mesh(tailGeo, dragonMat);
        tail.castShadow = true;
        tail.position.set(0, -0.3 * scale, 0.5 * scale);
        tail.rotation.x = Math.PI / 3;
        torso.add(tail);

        const tailSpike = new THREE.Mesh(new THREE.ConeGeometry(0.06 * scale, 0.2 * scale, 4), hornMat);
        tailSpike.position.y = 0.45 * scale;
        tailSpike.rotation.x = Math.PI / 2;
        tail.add(tailSpike);

        // Save limb references
        group.userData.limbs = {
            torso,
            head,
            leftLeg: leftLegPivot,
            rightLeg: rightLegPivot,
            leftWing: leftWingPivot,
            rightWing: rightWingPivot
        };
        group.userData.isProcedural = true;
        group.userData.entityKey = 'boss';

        return group;
    }

    /**
     * Create a procedural Jungle Monster model based on camp ID and role
     */
    static createJungleMonster(campId = '', role = '', colorHex = '#a855f7') {
        const group = new THREE.Group();
        group.name = `jungle_monster_${campId}_${role}`;

        const camp = campId.toLowerCase();
        const isSmall = role.toLowerCase().includes('small') || role.toLowerCase().includes('pack') || role.toLowerCase() === 'wolf';

        // Curated Materials
        const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8, metalness: 0.2 });
        const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9, metalness: 0.1 });
        const cyanRuneMat = new THREE.MeshStandardMaterial({
            color: '#22d3ee',
            emissive: '#0891b2',
            emissiveIntensity: 1.2,
            roughness: 0.2
        });
        const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.8, roughness: 0.2 });

        const redEarthMat = new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.8, metalness: 0.2 });
        const orangeLavaMat = new THREE.MeshStandardMaterial({
            color: '#f97316',
            emissive: '#ea580c',
            emissiveIntensity: 1.2,
            roughness: 0.2
        });
        const woodMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9 });

        // 1. BLUE SENTINEL (Blue Golem)
        if (camp.includes('blue_sentinel')) {
            const scale = isSmall ? 0.65 : 1.15;
            
            // Torso
            const torsoGeo = new THREE.BoxGeometry(0.7 * scale, 0.8 * scale, 0.6 * scale);
            const torso = new THREE.Mesh(torsoGeo, stoneMat);
            torso.castShadow = true;
            torso.position.y = 0.5 * scale;
            torso.userData.baseY = 0.5 * scale;
            group.add(torso);

            // Glowing chest core
            const core = new THREE.Mesh(new THREE.BoxGeometry(0.3 * scale, 0.4 * scale, 0.1 * scale), cyanRuneMat);
            core.position.set(0, 0.1 * scale, -0.31 * scale);
            torso.add(core);

            // Large shoulder pads
            const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.35 * scale, 0.35 * scale, 0.45 * scale), darkStoneMat);
            shoulderL.position.set(-0.5 * scale, 0.3 * scale, 0);
            const shoulderR = shoulderL.clone();
            shoulderR.position.x = 0.5 * scale;
            torso.add(shoulderL, shoulderR);

            // Head (Stone block with glowing visor slot)
            const headGeo = new THREE.BoxGeometry(0.3 * scale, 0.25 * scale, 0.3 * scale);
            const head = new THREE.Mesh(headGeo, stoneMat);
            head.position.set(0, 0.52 * scale, -0.1 * scale);
            head.userData.baseY = 0.52 * scale;
            torso.add(head);

            const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2 * scale, 0.05 * scale, 0.06 * scale), cyanRuneMat);
            visor.position.set(0, 0.05 * scale, -0.13 * scale);
            head.add(visor);

            // Legs
            const leftLegPivot = new THREE.Group();
            leftLegPivot.position.set(-0.25 * scale, 0.15 * scale, 0);
            const legGeo = new THREE.BoxGeometry(0.2 * scale, 0.4 * scale, 0.2 * scale);
            const leftLeg = new THREE.Mesh(legGeo, stoneMat);
            leftLeg.position.y = -0.2 * scale;
            leftLegPivot.add(leftLeg);
            torso.add(leftLegPivot);

            const rightLegPivot = new THREE.Group();
            rightLegPivot.position.set(0.25 * scale, 0.15 * scale, 0);
            const rightLeg = new THREE.Mesh(legGeo, stoneMat);
            rightLeg.position.y = -0.2 * scale;
            rightLegPivot.add(rightLeg);
            torso.add(rightLegPivot);

            // Heavy arms / fists
            const leftArmPivot = new THREE.Group();
            leftArmPivot.position.set(-0.58 * scale, 0.2 * scale, 0);
            const armGeo = new THREE.BoxGeometry(0.22 * scale, 0.65 * scale, 0.22 * scale);
            const leftArm = new THREE.Mesh(armGeo, stoneMat);
            leftArm.position.y = -0.3 * scale;
            leftArmPivot.add(leftArm);
            torso.add(leftArmPivot);

            // Glowing rune knuckles
            const knuckles = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.12 * scale, 0.24 * scale), cyanRuneMat);
            knuckles.position.y = -0.32 * scale;
            leftArm.add(knuckles);

            const rightArmPivot = new THREE.Group();
            rightArmPivot.position.set(0.58 * scale, 0.2 * scale, 0);
            const rightArm = new THREE.Mesh(armGeo, stoneMat);
            rightArm.position.y = -0.3 * scale;
            rightArmPivot.add(rightArm);
            torso.add(rightArmPivot);

            const knucklesR = knuckles.clone();
            rightArm.add(knucklesR);

            group.userData.limbs = {
                torso, head,
                leftLeg: leftLegPivot, rightLeg: rightLegPivot,
                leftArm: leftArmPivot, rightArm: rightArmPivot
            };
            group.userData.isProcedural = true;
            group.userData.entityKey = 'blue_sentinel';
            return group;
        }

        // 2. RED BRAMBLEBACK (Red Fire Golem)
        if (camp.includes('red_brambleback')) {
            const scale = isSmall ? 0.65 : 1.15;
            
            // Torso
            const torsoGeo = new THREE.BoxGeometry(0.7 * scale, 0.8 * scale, 0.6 * scale);
            const torso = new THREE.Mesh(torsoGeo, redEarthMat);
            torso.castShadow = true;
            torso.position.y = 0.5 * scale;
            torso.userData.baseY = 0.5 * scale;
            group.add(torso);

            // Glowing chest core
            const core = new THREE.Mesh(new THREE.BoxGeometry(0.3 * scale, 0.4 * scale, 0.1 * scale), orangeLavaMat);
            core.position.set(0, 0.1 * scale, -0.31 * scale);
            torso.add(core);

            // Wooden branches/roots on back
            const branchGeo = new THREE.CylinderGeometry(0.05 * scale, 0.05 * scale, 0.6 * scale, 5);
            branchGeo.rotateX(Math.PI / 4);
            const branchL = new THREE.Mesh(branchGeo, woodMat);
            branchL.position.set(-0.25 * scale, 0.4 * scale, 0.2 * scale);
            const branchR = branchL.clone();
            branchR.position.x = 0.25 * scale;
            torso.add(branchL, branchR);

            // Head (Stone block with glowing visor slot)
            const headGeo = new THREE.BoxGeometry(0.3 * scale, 0.25 * scale, 0.3 * scale);
            const head = new THREE.Mesh(headGeo, redEarthMat);
            head.position.set(0, 0.52 * scale, -0.1 * scale);
            head.userData.baseY = 0.52 * scale;
            torso.add(head);

            const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2 * scale, 0.05 * scale, 0.06 * scale), orangeLavaMat);
            visor.position.set(0, 0.05 * scale, -0.13 * scale);
            head.add(visor);

            // Legs
            const leftLegPivot = new THREE.Group();
            leftLegPivot.position.set(-0.25 * scale, 0.15 * scale, 0);
            const legGeo = new THREE.BoxGeometry(0.2 * scale, 0.4 * scale, 0.2 * scale);
            const leftLeg = new THREE.Mesh(legGeo, redEarthMat);
            leftLeg.position.y = -0.2 * scale;
            leftLegPivot.add(leftLeg);
            torso.add(leftLegPivot);

            const rightLegPivot = new THREE.Group();
            rightLegPivot.position.set(0.25 * scale, 0.15 * scale, 0);
            const rightLeg = new THREE.Mesh(legGeo, redEarthMat);
            rightLeg.position.y = -0.2 * scale;
            rightLegPivot.add(rightLeg);
            torso.add(rightLegPivot);

            // Heavy arms / fists
            const leftArmPivot = new THREE.Group();
            leftArmPivot.position.set(-0.58 * scale, 0.2 * scale, 0);
            const armGeo = new THREE.BoxGeometry(0.22 * scale, 0.65 * scale, 0.22 * scale);
            const leftArm = new THREE.Mesh(armGeo, redEarthMat);
            leftArm.position.y = -0.3 * scale;
            leftArmPivot.add(leftArm);
            torso.add(leftArmPivot);

            // Glowing lava knuckles
            const knuckles = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.12 * scale, 0.24 * scale), orangeLavaMat);
            knuckles.position.y = -0.32 * scale;
            leftArm.add(knuckles);

            const rightArmPivot = new THREE.Group();
            rightArmPivot.position.set(0.58 * scale, 0.2 * scale, 0);
            const rightArm = new THREE.Mesh(armGeo, redEarthMat);
            rightArm.position.y = -0.3 * scale;
            rightArmPivot.add(rightArm);
            torso.add(rightArmPivot);

            const knucklesR = knuckles.clone();
            rightArm.add(knucklesR);

            group.userData.limbs = {
                torso, head,
                leftLeg: leftLegPivot, rightLeg: rightLegPivot,
                leftArm: leftArmPivot, rightArm: rightArmPivot
            };
            group.userData.isProcedural = true;
            group.userData.entityKey = 'red_brambleback';
            return group;
        }

        // 3. GROMP (Green Toad)
        if (camp.includes('gromp')) {
            const scale = 1.0;
            const toadGreen = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.8 }); // Dark toad green
            const bellyCream = new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.7 }); // yellow belly
            const blackMat = new THREE.MeshBasicMaterial({ color: '#000000' });

            // Flattened oval body
            const bodyGeo = new THREE.SphereGeometry(0.55 * scale, 8, 8);
            bodyGeo.scale(1.2, 0.8, 1.1);
            const torso = new THREE.Mesh(bodyGeo, toadGreen);
            torso.castShadow = true;
            torso.position.y = 0.45 * scale;
            torso.userData.baseY = 0.45 * scale;
            group.add(torso);

            // Bloated belly
            const bellyGeo = new THREE.SphereGeometry(0.4 * scale, 8, 8);
            bellyGeo.scale(1.0, 0.5, 0.6);
            const belly = new THREE.Mesh(bellyGeo, bellyCream);
            belly.position.set(0, -0.15 * scale, -0.3 * scale);
            torso.add(belly);

            // Mouth lips
            const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.65 * scale, 0.08 * scale, 0.2 * scale), bellyCream);
            mouth.position.set(0, 0.05 * scale, -0.5 * scale);
            torso.add(mouth);

            // Bulbous eyes
            const eyeGeo = new THREE.SphereGeometry(0.12 * scale, 8, 8);
            const eyeL = new THREE.Mesh(eyeGeo, goldMat);
            eyeL.position.set(-0.25 * scale, 0.35 * scale, -0.3 * scale);
            const eyeR = eyeL.clone();
            eyeR.position.x = 0.25 * scale;
            torso.add(eyeL, eyeR);

            // Pupil boxes
            const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.04 * scale, 0.08 * scale, 0.04 * scale), blackMat);
            pupil.position.set(0, 0, -0.1 * scale);
            eyeL.add(pupil);
            const pupilR = pupil.clone();
            eyeR.add(pupilR);

            // Back legs (folded at sides)
            const legGeo = new THREE.BoxGeometry(0.16 * scale, 0.4 * scale, 0.16 * scale);
            const backLegL = new THREE.Mesh(legGeo, toadGreen);
            backLegL.position.set(-0.6 * scale, -0.1 * scale, 0.1 * scale);
            backLegL.rotation.z = Math.PI / 4;
            const backLegR = backLegL.clone();
            backLegR.position.x = 0.6 * scale;
            backLegR.rotation.z = -Math.PI / 4;
            torso.add(backLegL, backLegR);

            // Front tiny legs
            const frontLegL = new THREE.Mesh(new THREE.BoxGeometry(0.1 * scale, 0.35 * scale, 0.1 * scale), toadGreen);
            frontLegL.position.set(-0.25 * scale, -0.3 * scale, -0.4 * scale);
            const frontLegR = frontLegL.clone();
            frontLegR.position.x = 0.25 * scale;
            torso.add(frontLegL, frontLegR);

            group.userData.limbs = { torso };
            group.userData.isProcedural = true;
            group.userData.entityKey = 'gromp';
            return group;
        }

        // 4. RAPTOR (Red/Orange bird)
        if (camp.includes('raptors')) {
            const scale = isSmall ? 0.6 : 0.95;
            const raptorRed = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.6 });
            const beakMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.3, metalness: 0.1 });
            const blackMat = new THREE.MeshBasicMaterial({ color: '#000000' });

            // Torso (fluffy rounded body)
            const torsoGeo = new THREE.BoxGeometry(0.4 * scale, 0.48 * scale, 0.48 * scale);
            const torso = new THREE.Mesh(torsoGeo, raptorRed);
            torso.castShadow = true;
            torso.position.y = 0.5 * scale;
            torso.userData.baseY = 0.5 * scale;
            group.add(torso);

            // Feathery wings on side
            const wingGeo = new THREE.BoxGeometry(0.05 * scale, 0.3 * scale, 0.35 * scale);
            const wingL = new THREE.Mesh(wingGeo, raptorRed);
            wingL.position.set(-0.23 * scale, 0.05 * scale, 0);
            const wingR = wingL.clone();
            wingR.position.x = 0.23 * scale;
            torso.add(wingL, wingR);

            // Head and beak
            const head = new THREE.Mesh(new THREE.BoxGeometry(0.22 * scale, 0.22 * scale, 0.22 * scale), raptorRed);
            head.position.set(0, 0.36 * scale, -0.18 * scale);
            head.userData.baseY = 0.36 * scale;
            torso.add(head);

            // Long sharp beak
            const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06 * scale, 0.28 * scale, 4), beakMat);
            beak.rotation.x = -Math.PI / 2;
            beak.position.set(0, -0.02 * scale, -0.22 * scale);
            head.add(beak);

            // Crest feathers (gold spiky cones on head)
            const crest = new THREE.Mesh(new THREE.ConeGeometry(0.04 * scale, 0.18 * scale, 4), goldMat);
            crest.position.set(0, 0.16 * scale, 0.08 * scale);
            crest.rotation.x = Math.PI / 4;
            head.add(crest);

            // Eyes
            const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.04 * scale, 0.04 * scale, 0.04 * scale), blackMat);
            eyeL.position.set(-0.12 * scale, 0.05 * scale, -0.08 * scale);
            const eyeR = eyeL.clone();
            eyeR.position.x = 0.12 * scale;
            head.add(eyeL, eyeR);

            // Bird stick legs
            const leftLegPivot = new THREE.Group();
            leftLegPivot.position.set(-0.12 * scale, -0.24 * scale, 0);
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * scale, 0.025 * scale, 0.35 * scale, 6), beakMat);
            leg.position.y = -0.1 * scale;
            leftLegPivot.add(leg);
            torso.add(leftLegPivot);

            const rightLegPivot = new THREE.Group();
            rightLegPivot.position.set(0.12 * scale, -0.24 * scale, 0);
            const legR = leg.clone();
            rightLegPivot.add(legR);
            torso.add(rightLegPivot);

            group.userData.limbs = {
                torso, head,
                leftLeg: leftLegPivot, rightLeg: rightLegPivot
            };
            group.userData.isProcedural = true;
            group.userData.entityKey = 'raptors';
            return group;
        }

        // 5. WOLVES (Purple/Grey wolf)
        if (camp.includes('wolves')) {
            const scale = isSmall ? 0.6 : 1.0;
            const wolfPurple = new THREE.MeshStandardMaterial({ color: '#581c87', roughness: 0.7 }); // purple fur
            const innerFur = new THREE.MeshStandardMaterial({ color: '#a855f7', roughness: 0.8 }); // lighter accent
            const blackMat = new THREE.MeshBasicMaterial({ color: '#111827' });

            // Horizontally long body
            const torsoGeo = new THREE.BoxGeometry(0.38 * scale, 0.45 * scale, 0.75 * scale);
            const torso = new THREE.Mesh(torsoGeo, wolfPurple);
            torso.castShadow = true;
            torso.position.y = 0.4 * scale;
            torso.userData.baseY = 0.4 * scale;
            group.add(torso);

            // Shaggy mane on chest
            const maneGeo = new THREE.BoxGeometry(0.42 * scale, 0.35 * scale, 0.22 * scale);
            const mane = new THREE.Mesh(maneGeo, innerFur);
            mane.position.set(0, 0.05 * scale, -0.32 * scale);
            torso.add(mane);

            // Greater Murk Wolf has 2 heads!
            const isAlpha = !isSmall;
            const headsCount = isAlpha ? 2 : 1;

            const heads = [];

            for (let i = 0; i < headsCount; i++) {
                const head = new THREE.Group();
                if (isAlpha) {
                    // Offset heads left and right
                    head.position.set((i === 0 ? -0.18 : 0.18) * scale, 0.35 * scale, -0.38 * scale);
                } else {
                    head.position.set(0, 0.35 * scale, -0.38 * scale);
                }
                head.userData.baseY = head.position.y;
                torso.add(head);
                heads.push(head);

                // Head Box
                const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.22 * scale, 0.24 * scale), wolfPurple);
                head.add(headBox);

                // Pointy Ears
                const earGeo = new THREE.ConeGeometry(0.05 * scale, 0.15 * scale, 4);
                const earL = new THREE.Mesh(earGeo, wolfPurple);
                earL.position.set(-0.08 * scale, 0.15 * scale, 0.04 * scale);
                const earR = earL.clone();
                earR.position.x = 0.08 * scale;
                headBox.add(earL, earR);

                // Snout / Muzzle
                const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 0.1 * scale, 0.22 * scale), blackMat);
                snout.position.set(0, -0.04 * scale, -0.18 * scale);
                headBox.add(snout);

                // Small white fangs
                const fangGeo = new THREE.BoxGeometry(0.02 * scale, 0.06 * scale, 0.02 * scale);
                const fangMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
                const fangL = new THREE.Mesh(fangGeo, fangMat);
                fangL.position.set(-0.04 * scale, -0.06 * scale, -0.08 * scale);
                const fangR = fangL.clone();
                fangR.position.x = 0.04 * scale;
                snout.add(fangL, fangR);

                // Red glowing eyes
                const redEyeMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
                const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.04 * scale, 0.04 * scale, 0.04 * scale), redEyeMat);
                eyeL.position.set(-0.08 * scale, 0.05 * scale, -0.08 * scale);
                const eyeR = eyeL.clone();
                eyeR.position.x = 0.08 * scale;
                headBox.add(eyeL, eyeR);
            }

            // 4 legs (Walkable legs)
            const leftLegPivot = new THREE.Group();
            leftLegPivot.position.set(-0.16 * scale, -0.2 * scale, -0.22 * scale);
            const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1 * scale, 0.42 * scale, 0.1 * scale), wolfPurple);
            legLMesh.position.y = -0.15 * scale;
            leftLegPivot.add(legLMesh);
            torso.add(leftLegPivot);

            const rightLegPivot = new THREE.Group();
            rightLegPivot.position.set(0.16 * scale, -0.2 * scale, -0.22 * scale);
            const legR = legLMesh.clone();
            rightLegPivot.add(legR);
            torso.add(rightLegPivot);

            // Back legs
            const backLegL = new THREE.Group();
            backLegL.position.set(-0.16 * scale, -0.2 * scale, 0.22 * scale);
            const legBL = legLMesh.clone();
            backLegL.add(legBL);
            torso.add(backLegL);

            const backLegR = new THREE.Group();
            backLegR.position.set(0.16 * scale, -0.2 * scale, 0.22 * scale);
            const legBR = legLMesh.clone();
            backLegR.add(legBR);
            torso.add(backLegR);

            // Bushy tail
            const tailGeo = new THREE.CylinderGeometry(0.06 * scale, 0.02 * scale, 0.4 * scale, 6);
            const tail = new THREE.Mesh(tailGeo, wolfPurple);
            tail.position.set(0, -0.05 * scale, 0.45 * scale);
            tail.rotation.x = Math.PI / 4;
            torso.add(tail);

            group.userData.limbs = {
                torso,
                head: heads[0], // Main animator target
                leftLeg: leftLegPivot,
                rightLeg: rightLegPivot
            };
            group.userData.isProcedural = true;
            group.userData.entityKey = 'wolves';
            return group;
        }

        // FALLBACK: Default crab-like Jungle Monster
        const shellMat = new THREE.MeshStandardMaterial({
            color: '#64748b', // Slate grey body
            roughness: 0.5,
            metalness: 0.3
        });
        const spikeMat = new THREE.MeshStandardMaterial({
            color: '#d946ef', // Bright purple glowing spikes
            emissive: '#d946ef',
            emissiveIntensity: 0.8,
            roughness: 0.2
        });
        const eyeMat = new THREE.MeshBasicMaterial({
            color: '#ffffff'
        });

        // 1. Shell (Body)
        const shellGeo = new THREE.SphereGeometry(0.7, 12, 12);
        shellGeo.scale(1.3, 0.7, 1.1); // flatten sphere
        const shell = new THREE.Mesh(shellGeo, shellMat);
        shell.castShadow = true;
        shell.receiveShadow = true;
        shell.position.y = 0.45;
        shell.userData.baseY = 0.45;
        group.add(shell);

        // 2. Glowing Spikes
        const spikeGeo = new THREE.ConeGeometry(0.12, 0.45, 5);
        spikeGeo.rotateX(Math.PI / 2); // point outward when attached
        
        const spikePositions = [
            { x: 0, y: 0.4, z: 0, rx: -Math.PI / 2, ry: 0, rz: 0 },
            { x: 0.35, y: 0.3, z: 0.25, rx: -Math.PI / 3, ry: Math.PI / 6, rz: 0 },
            { x: -0.35, y: 0.3, z: 0.25, rx: -Math.PI / 3, ry: -Math.PI / 6, rz: 0 },
            { x: 0.45, y: 0.25, z: -0.25, rx: -Math.PI / 3, ry: Math.PI / 3, rz: 0 },
            { x: -0.45, y: 0.25, z: -0.25, rx: -Math.PI / 3, ry: -Math.PI / 3, rz: 0 },
            { x: 0.2, y: 0.35, z: -0.4, rx: -Math.PI / 4, ry: Math.PI / 8, rz: 0 },
            { x: -0.2, y: 0.35, z: -0.4, rx: -Math.PI / 4, ry: -Math.PI / 8, rz: 0 }
        ];

        for (const sp of spikePositions) {
            const spike = new THREE.Mesh(spikeGeo, spikeMat);
            spike.position.set(sp.x, sp.y, sp.z);
            spike.rotation.set(sp.rx, sp.ry, sp.rz);
            shell.add(spike);
        }

        // 3. Claws (Front claws / pinches)
        const clawGeo = new THREE.BoxGeometry(0.25, 0.2, 0.3);
        const leftClawPivot = new THREE.Group();
        leftClawPivot.position.set(-0.6, 0.1, -0.6);
        const leftClaw = new THREE.Mesh(clawGeo, spikeMat);
        leftClaw.position.set(0, 0, -0.1);
        leftClawPivot.add(leftClaw);
        shell.add(leftClawPivot);

        const rightClawPivot = new THREE.Group();
        rightClawPivot.position.set(0.6, 0.1, -0.6);
        const rightClaw = new THREE.Mesh(clawGeo, spikeMat);
        rightClaw.position.set(0, 0, -0.1);
        rightClawPivot.add(rightClaw);
        shell.add(rightClawPivot);

        // 4. Little Crab Legs (3 on left, 3 on right)
        const legGeo = new THREE.CylinderGeometry(0.06, 0.04, 0.4, 8);
        legGeo.rotateZ(Math.PI / 6); // bend leg
        
        for (let i = 0; i < 3; i++) {
            const leftLeg = new THREE.Mesh(legGeo, shellMat);
            leftLeg.position.set(-0.7, -0.25, -0.3 + i * 0.3);
            leftLeg.rotation.y = -Math.PI / 4 + i * (Math.PI / 8);
            shell.add(leftLeg);

            const rightLeg = new THREE.Mesh(legGeo, shellMat);
            rightLeg.position.set(0.7, -0.25, -0.3 + i * 0.3);
            rightLeg.rotation.y = Math.PI / 4 - i * (Math.PI / 8);
            rightLeg.rotation.z = -Math.PI / 3; // mirror bend
            shell.add(rightLeg);
        }

        // 5. White eyes
        const eyeGeo = new THREE.SphereGeometry(0.06, 8, 8);
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
        leftEye.position.set(-0.25, 0.25, -0.9);
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
        rightEye.position.set(0.25, 0.25, -0.9);
        shell.add(leftEye, rightEye);

        // Save limbs for animation
        group.userData.limbs = {
            torso: shell,
            leftArm: leftClawPivot,
            rightArm: rightClawPivot
        };
        group.userData.isProcedural = true;
        group.userData.entityKey = 'jungle_monster';

        return group;
    }
}

/**
 * ProceduralAnimator
 * Updates the rotations of limbs based on velocity (walking)
 * and attack status (attacking) using math equations.
 */
export class ProceduralAnimator {
    /**
     * Animate entity parts
     * @param {BaseEntity} entity - Entity instance
     * @param {number} dt - delta time in seconds
     */
    static update(entity, dt) {
        if (!entity.mesh || !entity.mesh.userData || !entity.mesh.userData.isProcedural) return;

        const limbs = entity.mesh.userData.limbs;
        if (!limbs) return;

        // Initialize anim state timers
        if (entity.animAccumulator === undefined) entity.animAccumulator = 0;

        // Check if entity is moving
        const velocity = entity.body ? entity.body.velocity : null;
        let isMoving = false;
        if (velocity) {
            const speedSq = velocity.x * velocity.x + velocity.z * velocity.z;
            isMoving = speedSq > 0.09; // speed threshold of 0.3 units/sec
        }

        // Apply visual updates
        if (isMoving && !entity.isDead) {
            // Speed up swing speed based on entity movement speed
            const speed = entity.state ? (entity.state.moveSpeed || 325) : 325;
            const cycleSpeed = (speed / 325) * 12.0; // multiplier
            entity.animAccumulator += dt * cycleSpeed;

            // Math.sin oscillations
            const maxSwing = 0.55; // max rotation swing in rad (~30 degrees)
            const legSwing = maxSwing * Math.sin(entity.animAccumulator);
            const armSwing = maxSwing * Math.sin(entity.animAccumulator + Math.PI); // opposite phase

            // 1. Swing legs
            if (limbs.leftLeg) limbs.leftLeg.rotation.x = legSwing;
            if (limbs.rightLeg) limbs.rightLeg.rotation.x = -legSwing;

            // 2. Swing arms (if not attacking)
            if (entity.attackTimer <= 0) {
                if (limbs.leftArm) limbs.leftArm.rotation.x = armSwing * 0.7;
                if (limbs.rightArm) limbs.rightArm.rotation.x = -armSwing * 0.7;
            }

            // 3. Bob body/head
            const bobHeight = 0.04;
            const bob = Math.abs(Math.sin(entity.animAccumulator * 2.0)) * bobHeight;
            
            if (limbs.torso) {
                limbs.torso.position.y = limbs.torso.userData.baseY + bob * 0.5;
                limbs.torso.rotation.y = Math.sin(entity.animAccumulator) * 0.05;
            }
            if (limbs.head) {
                limbs.head.position.y = limbs.head.userData.baseY + bob;
            }

            // 4. Flap wings for Boss
            if (limbs.leftWing && limbs.rightWing) {
                const wingFlap = 0.5 * Math.sin(entity.animAccumulator * 1.5);
                limbs.leftWing.rotation.z = wingFlap;
                limbs.rightWing.rotation.z = -wingFlap;
            }
        } else {
            // Return to Idle (lerp back to default joints)
            const lerpSpeed = dt * 8.0;

            if (limbs.leftLeg) limbs.leftLeg.rotation.x += (0 - limbs.leftLeg.rotation.x) * lerpSpeed;
            if (limbs.rightLeg) limbs.rightLeg.rotation.x += (0 - limbs.rightLeg.rotation.x) * lerpSpeed;

            if (entity.attackTimer <= 0) {
                if (limbs.leftArm) {
                    limbs.leftArm.rotation.x += (0 - limbs.leftArm.rotation.x) * lerpSpeed;
                    limbs.leftArm.rotation.y += (0 - limbs.leftArm.rotation.y) * lerpSpeed;
                    limbs.leftArm.rotation.z += (0 - limbs.leftArm.rotation.z) * lerpSpeed;
                }
                if (limbs.rightArm) {
                    limbs.rightArm.rotation.x += (0 - limbs.rightArm.rotation.x) * lerpSpeed;
                    limbs.rightArm.rotation.y += (0 - limbs.rightArm.rotation.y) * lerpSpeed;
                    limbs.rightArm.rotation.z += (0 - limbs.rightArm.rotation.z) * lerpSpeed;
                }
                if (limbs.rightLeg) {
                    limbs.rightLeg.rotation.x += (0 - limbs.rightLeg.rotation.x) * lerpSpeed;
                }
            }

            if (limbs.torso) {
                limbs.torso.position.y += (limbs.torso.userData.baseY - limbs.torso.position.y) * lerpSpeed;
                limbs.torso.position.z += (0 - limbs.torso.position.z) * lerpSpeed;
                limbs.torso.rotation.x += (0 - limbs.torso.rotation.x) * lerpSpeed;
                limbs.torso.rotation.y += (0 - limbs.torso.rotation.y) * lerpSpeed;
            }
            if (limbs.head) {
                limbs.head.position.y += (limbs.head.userData.baseY - limbs.head.position.y) * lerpSpeed;
            }

            // Dragon wing breathing
            if (limbs.leftWing && limbs.rightWing) {
                entity.animAccumulator += dt * 2.0;
                const breathWing = 0.12 * Math.sin(entity.animAccumulator);
                limbs.leftWing.rotation.z = breathWing;
                limbs.rightWing.rotation.z = -breathWing;
            }
        }

        // Handle Attack swing animation
        if (entity.attackTimer > 0 && !entity.isDead) {
            const attackSpeed = entity.state ? (entity.state.attackSpeed || 0.65) : 0.65;
            const attackDuration = 1.0 / attackSpeed;
            const progress = entity.attackTimer / attackDuration; // 1.0 down to 0.0

            // Snappy strike ease curve: Strike peaks in first 20% of animation, then recovers slowly
            const t = 1.0 - progress;
            let swingFactor = 0;
            if (t < 0.2) {
                const strikeProgress = t / 0.2;
                swingFactor = 1.0 - Math.pow(1.0 - strikeProgress, 3); // Snappy acceleration
            } else {
                const recoveryProgress = (t - 0.2) / 0.8;
                swingFactor = Math.cos(recoveryProgress * Math.PI / 2); // Smooth follow-through
            }

            const heroKey = entity.id ? entity.id.toLowerCase() : '';

            if (heroKey.includes('garen')) {
                // heavy two-handed overhead smash forward with torso lunge
                if (limbs.rightArm) {
                    limbs.rightArm.rotation.x = Math.PI / 1.15 * swingFactor;
                    limbs.rightArm.rotation.z = -0.2 * swingFactor;
                }
                if (limbs.leftArm) {
                    limbs.leftArm.rotation.x = Math.PI / 1.15 * swingFactor;
                    limbs.leftArm.rotation.z = 0.2 * swingFactor;
                }
                if (limbs.torso) {
                    limbs.torso.rotation.x = -0.45 * swingFactor; // lean deep forward
                    limbs.torso.position.z = -0.45 * swingFactor; // lunge forward
                }
            } else if (heroKey.includes('yasuo')) {
                // fast diagonal slash forward with torso twist and lunge
                if (limbs.rightArm) {
                    limbs.rightArm.rotation.x = Math.PI / 1.1 * swingFactor;
                    limbs.rightArm.rotation.y = -Math.PI / 2.5 * swingFactor;
                }
                if (limbs.torso) {
                    limbs.torso.rotation.y = 0.3 * swingFactor;
                    limbs.torso.position.z = -0.35 * swingFactor;
                }
            } else if (heroKey.includes('ashe')) {
                // archer drawing bow: left arm holds bow forward, right arm draws back
                if (limbs.leftArm) {
                    limbs.leftArm.rotation.x = Math.PI / 1.9;
                    limbs.leftArm.rotation.y = 0.1;
                }
                if (limbs.rightArm) {
                    limbs.rightArm.rotation.x = Math.PI / 3.0 - (0.75 * swingFactor);
                    limbs.rightArm.rotation.y = -Math.PI / 4.0 - (0.6 * swingFactor);
                }
                if (limbs.torso) {
                    limbs.torso.position.z = 0.15 * swingFactor; // lean back slightly to draw
                }
            } else if (heroKey.includes('goku')) {
                // rapid kung-fu punch: alternate left/right arm thrust forward with torso twist
                const isLeftPunch = Math.floor(Date.now() / 450) % 2 === 0;
                if (isLeftPunch) {
                    if (limbs.leftArm) limbs.leftArm.rotation.x = Math.PI / 1.2 * swingFactor;
                    if (limbs.rightArm) limbs.rightArm.rotation.x = 0;
                } else {
                    if (limbs.rightArm) limbs.rightArm.rotation.x = Math.PI / 1.2 * swingFactor;
                    if (limbs.leftArm) limbs.leftArm.rotation.x = 0;
                }
                if (limbs.torso) {
                    limbs.torso.position.z = -0.4 * swingFactor; // punch forward lunge
                    limbs.torso.rotation.y = (isLeftPunch ? 0.25 : -0.25) * swingFactor;
                }
            } else if (heroKey.includes('ronaldo')) {
                // high soccer kick forward, leaning torso back to balance
                if (limbs.rightLeg) {
                    limbs.rightLeg.rotation.x = Math.PI / 2.1 * swingFactor;
                }
                if (limbs.leftArm) {
                    limbs.leftArm.rotation.x = -0.3 * swingFactor;
                }
                if (limbs.torso) {
                    limbs.torso.rotation.x = 0.45 * swingFactor; // lean backward for kicking balance
                    limbs.torso.position.z = 0.15 * swingFactor;
                }
            } else if (heroKey.includes('sontung')) {
                // mic swing / hand wave forward
                if (limbs.rightArm) {
                    limbs.rightArm.rotation.x = Math.PI / 2.5 + (0.8 * swingFactor);
                    limbs.rightArm.rotation.z = -0.3 * swingFactor;
                }
                if (limbs.torso) {
                    limbs.torso.rotation.y = -0.2 * swingFactor;
                }
            } else {
                // Default generic swing forward
                if (limbs.rightArm) {
                    limbs.rightArm.rotation.x = Math.PI / 2.0 * swingFactor;
                    limbs.rightArm.rotation.y = -Math.PI / 6.0 * swingFactor;
                }
            }
        }
    }
}

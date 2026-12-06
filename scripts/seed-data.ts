/** Sample decks for the demo accounts. Content is original study material. */

export interface SeedDeck {
	name: string;
	description: string;
	color: 'indigo' | 'teal' | 'amber' | 'rose' | 'violet' | 'slate';
	newPerDay: number;
	/** Days of history to simulate (0 = brand-new deck). */
	historyDays: number;
	cards: [front: string, back: string, tags: string][];
}

export const DEMO_DECKS: SeedDeck[] = [
	{
		name: 'Spanish A2 — everyday vocabulary',
		description: 'High-frequency words and phrases for getting around, eating out and small talk.',
		color: 'amber',
		newPerDay: 4,
		historyDays: 34,
		cards: [
			['la biblioteca', 'the library', 'places'],
			['el ayuntamiento', 'the town hall', 'places'],
			['la farmacia', 'the pharmacy', 'places'],
			['el andén', 'the (train) platform', 'travel'],
			['el billete de ida y vuelta', 'the return ticket', 'travel'],
			['¿A qué hora sale el tren?', 'What time does the train leave?', 'travel phrases'],
			['facturar el equipaje', 'to check in luggage', 'travel verbs'],
			['la cuenta, por favor', 'the bill, please', 'food phrases'],
			['el plato del día', 'the dish of the day', 'food'],
			['estar lleno/a', 'to be full (after eating)', 'food'],
			['probar', 'to try / to taste', 'verbs food'],
			['pedir', 'to order / to ask for', 'verbs'],
			['soler + infinitive', 'to usually do something', 'grammar'],
			['acabar de + infinitive', 'to have just done something', 'grammar'],
			['volver a + infinitive', 'to do something again', 'grammar'],
			['el fin de semana', 'the weekend', 'time'],
			['pasado mañana', 'the day after tomorrow', 'time'],
			['anteayer', 'the day before yesterday', 'time'],
			['a menudo', 'often', 'adverbs'],
			['de vez en cuando', 'from time to time', 'adverbs'],
			['todavía no', 'not yet', 'adverbs'],
			['el sobrino / la sobrina', 'the nephew / the niece', 'family'],
			['los suegros', 'the parents-in-law', 'family'],
			['el vecino / la vecina', 'the neighbour', 'people'],
			['madrugar', 'to get up early', 'verbs routine'],
			['ducharse', 'to take a shower', 'verbs routine'],
			['quedar con alguien', 'to meet up with someone', 'verbs social'],
			['echar de menos', 'to miss (someone/something)', 'verbs social'],
			['tener ganas de', 'to feel like (doing)', 'expressions'],
			['me da igual', "I don't mind / it's all the same to me", 'expressions'],
			['¡Qué rollo!', 'What a drag! / How boring!', 'expressions informal'],
			['el paro', 'unemployment', 'work'],
			['el sueldo', 'the salary', 'work'],
			['la reunión', 'the meeting', 'work'],
			['alquilar', 'to rent', 'home verbs'],
			['el piso', 'the flat / apartment (Spain)', 'home'],
			['la nevera', 'the fridge', 'home'],
			['el grifo', 'the tap / faucet', 'home'],
			['ahorrar', 'to save (money, time)', 'verbs'],
			['merecer la pena', 'to be worth it', 'expressions']
		]
	},
	{
		name: 'AWS Solutions Architect — core services',
		description:
			'What each service is for and the trade-offs that come up in architecture questions.',
		color: 'indigo',
		newPerDay: 3,
		historyDays: 24,
		cards: [
			[
				'Which S3 storage class suits data accessed less than once a quarter but needing millisecond retrieval?',
				'S3 Glacier Instant Retrieval',
				's3 storage'
			],
			['S3 Standard-IA minimum storage duration charge', '30 days', 's3 storage'],
			[
				'What does an S3 lifecycle rule do?',
				'Transitions objects between storage classes or expires them after a set age',
				's3'
			],
			[
				'Difference between a security group and a network ACL',
				'Security groups are stateful and attach to ENIs; NACLs are stateless and apply to subnets',
				'vpc security'
			],
			[
				'What gives instances in a private subnet outbound internet access?',
				'A NAT gateway in a public subnet (route 0.0.0.0/0 to it)',
				'vpc'
			],
			['VPC gateway endpoints are available for which services?', 'Amazon S3 and DynamoDB', 'vpc'],
			[
				'RDS Multi-AZ vs read replicas',
				'Multi-AZ = synchronous standby for availability; read replicas = asynchronous copies for read scaling',
				'rds databases'
			],
			['Aurora storage auto-scales up to…', '128 TiB per cluster volume', 'aurora databases'],
			[
				'DynamoDB: what is a GSI?',
				'Global secondary index — alternate partition/sort key, eventually consistent, own throughput',
				'dynamodb databases'
			],
			[
				'When to choose DynamoDB on-demand capacity',
				'Unpredictable or spiky traffic where you prefer pay-per-request over capacity planning',
				'dynamodb'
			],
			[
				'SQS standard vs FIFO',
				'Standard: at-least-once, best-effort order, near-unlimited throughput. FIFO: exactly-once processing, strict order, limited throughput',
				'sqs messaging'
			],
			[
				'SQS visibility timeout',
				'Time a received message stays hidden from other consumers before it reappears',
				'sqs messaging'
			],
			[
				'SNS + SQS fan-out pattern',
				'Publish once to an SNS topic, which delivers to multiple subscribed SQS queues',
				'sns messaging'
			],
			['Lambda maximum execution time', '15 minutes', 'lambda compute'],
			[
				'What is Lambda provisioned concurrency for?',
				'Keeps functions initialised to avoid cold-start latency',
				'lambda compute'
			],
			[
				'ALB vs NLB',
				'ALB: layer 7, HTTP routing by path/host. NLB: layer 4, TCP/UDP, static IPs, ultra-low latency',
				'elb networking'
			],
			[
				'CloudFront origin access control (OAC)',
				'Lets CloudFront read a private S3 bucket so users cannot bypass the CDN',
				'cloudfront'
			],
			[
				'Route 53 failover routing',
				'Sends traffic to a primary record and fails over to a secondary when health checks fail',
				'route53'
			],
			[
				'EBS gp3 vs io2',
				'gp3: general purpose, baseline 3,000 IOPS, independent throughput. io2: provisioned IOPS for latency-sensitive databases',
				'ebs storage'
			],
			[
				'EFS vs EBS',
				'EFS is a shared NFS file system across AZs; EBS is block storage attached to one instance in one AZ',
				'storage'
			],
			[
				'What does AWS KMS envelope encryption mean?',
				'Data is encrypted with a data key, and the data key is encrypted with a KMS key',
				'kms security'
			],
			[
				'IAM: identity-based vs resource-based policy',
				'Identity-based attach to users/roles; resource-based attach to the resource (e.g. S3 bucket policy) and name principals',
				'iam security'
			],
			[
				'Auto Scaling target tracking policy',
				'Adjusts capacity to keep a metric (e.g. 50% CPU) near a target value',
				'ec2 compute'
			],
			[
				'Spot Instances are best for…',
				'Fault-tolerant, flexible workloads — up to 90% cheaper but can be interrupted with 2 minutes notice',
				'ec2 cost'
			],
			[
				'AWS Backup does what?',
				'Centrally manages and automates backups across services with backup plans and vaults',
				'resilience'
			]
		]
	},
	{
		name: 'Human anatomy — bones',
		description: 'Bones of the skeleton by region. Good warm-up deck for A&P 1.',
		color: 'rose',
		newPerDay: 4,
		historyDays: 14,
		cards: [
			['Longest bone in the human body', 'Femur', 'lower-limb'],
			['Bone of the upper arm', 'Humerus', 'upper-limb'],
			['Two bones of the forearm', 'Radius (thumb side) and ulna', 'upper-limb'],
			['Kneecap', 'Patella', 'lower-limb'],
			['Two bones of the lower leg', 'Tibia (shin, medial) and fibula (lateral)', 'lower-limb'],
			['Collarbone', 'Clavicle', 'shoulder'],
			['Shoulder blade', 'Scapula', 'shoulder'],
			['Breastbone', 'Sternum', 'thorax'],
			['How many pairs of ribs?', '12 pairs (7 true, 3 false, 2 floating)', 'thorax'],
			['Number of cervical vertebrae', '7', 'spine'],
			['Number of thoracic vertebrae', '12', 'spine'],
			['Number of lumbar vertebrae', '5', 'spine'],
			['First cervical vertebra', 'Atlas (C1)', 'spine'],
			['Second cervical vertebra', 'Axis (C2)', 'spine'],
			['Only movable bone of the skull', 'Mandible (lower jaw)', 'skull'],
			['Bone at the back and base of the skull', 'Occipital bone', 'skull'],
			['Wrist bones (collective name and count)', 'Carpals — 8', 'upper-limb'],
			['Ankle bones (collective name and count)', 'Tarsals — 7', 'lower-limb'],
			['Heel bone', 'Calcaneus', 'lower-limb'],
			['Smallest bone in the body', 'Stapes (in the middle ear)', 'skull']
		]
	},
	{
		name: 'Music theory — intervals & chords',
		description: 'Just started: interval names, chord formulas and a few cadences.',
		color: 'violet',
		newPerDay: 5,
		historyDays: 2,
		cards: [
			['Semitones in a perfect fifth', '7', 'intervals'],
			['Semitones in a major third', '4', 'intervals'],
			['Semitones in a minor seventh', '10', 'intervals'],
			[
				'Tritone = which intervals?',
				'Augmented fourth / diminished fifth (6 semitones)',
				'intervals'
			],
			['Major triad formula', '1 – 3 – 5', 'chords'],
			['Minor triad formula', '1 – ♭3 – 5', 'chords'],
			['Diminished triad formula', '1 – ♭3 – ♭5', 'chords'],
			['Dominant seventh chord formula', '1 – 3 – 5 – ♭7', 'chords'],
			['Notes of a C major 7 chord', 'C – E – G – B', 'chords'],
			['Perfect (authentic) cadence', 'V → I', 'cadences'],
			['Plagal ("Amen") cadence', 'IV → I', 'cadences'],
			['Deceptive cadence', 'V → vi', 'cadences'],
			['Relative minor of G major', 'E minor', 'keys'],
			['Key with three flats (major)', 'E♭ major', 'keys'],
			['Order of sharps', 'F C G D A E B', 'keys']
		]
	}
];

export const SECOND_USER_DECKS: SeedDeck[] = [
	{
		name: 'Portuguese for a Lisbon trip',
		description: 'Survival phrases for a week in Portugal.',
		color: 'teal',
		newPerDay: 5,
		historyDays: 5,
		cards: [
			['Bom dia', 'Good morning', 'greetings'],
			['Obrigado / Obrigada', 'Thank you (said by a man / a woman)', 'greetings'],
			['Com licença', 'Excuse me (to get past)', 'phrases'],
			['Onde fica a estação?', 'Where is the station?', 'travel'],
			['Um café, por favor', 'An espresso, please', 'food'],
			['A conta, se faz favor', 'The bill, please', 'food'],
			['Quanto custa?', 'How much is it?', 'shopping'],
			['o elétrico', 'the tram', 'travel'],
			['a pastelaria', 'the pastry shop / café', 'places'],
			['Fala inglês?', 'Do you speak English?', 'phrases'],
			['Não percebo', "I don't understand (European PT)", 'phrases'],
			['à esquerda / à direita', 'on the left / on the right', 'directions'],
			['sempre em frente', 'straight ahead', 'directions'],
			['o bilhete', 'the ticket', 'travel'],
			['Até logo', 'See you later', 'greetings']
		]
	}
];

/**
 * FAQ and booking policies, as approved by the client (British English).
 * The same rules apply to both spas; answers that depend on the spa are built
 * from its data.
 */
import type { Location } from './locations';
import { formatTime } from '../lib/hours';

export interface PolicyItem {
  question: string;
  answer: string[];
}

export interface PolicyGroup {
  title: string;
  items: PolicyItem[];
}

export const conductStatement =
  'At KAMA Spa, cleanliness, discretion, mutual respect and professional standards are fundamental to every treatment. We reserve the right to decline or discontinue a treatment if our hygiene or professional conduct standards are not respected.';

export function policyGroups(location?: Location): PolicyGroup[] {
  const hoursAnswer = location
    ? `We are open seven days a week, from ${formatTime(location.hours.open)} to ${formatTime(location.hours.close)}, with our last appointment at ${formatTime(location.hours.lastAppointment)}.`
    : 'Both of our spas are open seven days a week. Please see each spa\'s page for its opening hours.';

  return [
    {
      title: 'Booking & Payment',
      items: [
        {
          question: 'Do I need to book in advance?',
          answer: ['Advance booking is recommended to ensure your preferred appointment time.'],
        },
        {
          question: 'How is my appointment confirmed?',
          answer: [
            'All appointments are confirmed directly by our reception team via WhatsApp. Once your appointment is confirmed, you will receive the full address.',
          ],
        },
        {
          question: 'Do I need to pay a deposit?',
          answer: ['No advance payment or deposit is required. Payment is made upon arrival at the spa.'],
        },
        {
          question: 'What payment methods do you accept?',
          answer: ['We accept cash and bank transfers. Card payments are not currently available.'],
        },
        { question: 'What are your opening hours?', answer: [hoursAnswer] },
        ...(location ? [{ question: 'Where are you located?', answer: [location.copy.locationAnswer] }] : []),
      ],
    },
    {
      title: 'Cancellation & Late Arrival',
      items: [
        {
          question: 'What is your cancellation policy?',
          answer: [
            "Should you need to cancel or reschedule your appointment, we kindly ask that you provide at least two hours' notice. We appreciate your consideration for our therapists and other clients.",
          ],
        },
        {
          question: 'What happens if I arrive late?',
          answer: [
            'We allow a grace period of up to 10 minutes. However, late arrivals may result in a reduction of your treatment duration, with the original treatment price remaining unchanged.',
          ],
        },
        {
          question: 'Do I need to arrive early?',
          answer: [
            'We kindly ask clients to arrive at their scheduled appointment time to ensure a smooth and comfortable experience.',
          ],
        },
      ],
    },
    {
      title: 'Health, Safety & Personal Hygiene',
      items: [
        {
          question: 'Is there a minimum age requirement?',
          answer: [
            'KAMA Spa welcomes clients aged 18 and over. Valid identification may be requested where necessary.',
          ],
        },
        {
          question: 'Is shower time included in the treatment duration?',
          answer: [
            'Yes. Any time spent showering before or after your treatment is included within your selected treatment duration.',
          ],
        },
        {
          question: 'What are your personal hygiene requirements?',
          answer: [
            'At KAMA Spa, we maintain exceptionally high standards of cleanliness and personal hygiene. We kindly ask all clients to arrive well-groomed and freshly showered. Good personal hygiene is essential to ensuring a comfortable, respectful and high-quality experience for both our clients and therapists.',
          ],
        },
        {
          question: 'Should I inform my therapist about allergies or skin conditions?',
          answer: [
            'For your safety and well-being, please inform your therapist before your treatment if you have any allergies, skin sensitivities, dermatological conditions, recent injuries or other relevant health concerns.',
            'This includes any known sensitivities to oils, creams, fragrances or other cosmetic products.',
            'Depending on your individual circumstances, certain treatments may need to be adapted, postponed or declined for health and safety reasons.',
          ],
        },
      ],
    },
  ];
}

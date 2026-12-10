const courses = [
  {
    name: 'Mathematics', icon: 'math', color: 'mint', topic: 'Numbers, shapes & patterns',
    claims: [
      ['Zero is an even integer.', true, 'An even integer can be written as 2 × n for some integer n. Zero is 2 × 0.'],
      ['A 20% discount followed by a 20% price increase restores the original price.', false, 'Start with $100. The discount gives $80, and 20% of $80 is $16. The final price is $96.'],
      ['Every square is a rectangle.', true, 'A rectangle has four right angles. A square satisfies that definition and also has four equal sides.'],
      ['A larger denominator always makes a positive fraction larger when its numerator stays the same.', false, 'Compare 1/3 with 1/6. Splitting the same whole into more equal parts makes each part smaller.'],
      ['Two fair coin tosses can both land heads.', true, 'The tosses are independent. The chance of two heads is 1/2 × 1/2, or 1/4.'],
      ['The number 1 is prime.', false, 'A prime has exactly two positive divisors. The number 1 has only one positive divisor.'],
      ['Doubling the side length of a square quadruples its area.', true, 'If the side is s, the area is s². After doubling, the area is (2s)² = 4s².'],
      ['The mean of a list of integers must be one of the numbers in the list.', false, 'The mean of 2 and 4 is 3. An average can fall between the values that produced it.']
    ]
  },
  {
    name: 'English', icon: 'english', color: 'peach', topic: 'Grammar, words & literature',
    claims: [
      ['In “the children’s books,” the apostrophe marks possession.', true, 'Children is already plural. Adding ’s shows that the books belong to the children.'],
      ['“Its” always means “it is.”', false, 'Its shows possession, as in “the dog wagged its tail.” It’s, with an apostrophe, can mean “it is” or “it has.”'],
      ['“The wind whispered” is an example of personification.', true, 'Whispering is a human action. Giving that action to the wind is personification.'],
      ['A narrator who uses “I” must be the author of the story.', false, 'The author can invent a first-person narrator. The “I” belongs to that narrative voice.'],
      ['“Their” and “there” are homophones in standard English.', true, 'They have the same pronunciation but different meanings and spellings.'],
      ['“The cake was eaten by Ava” uses the active voice.', false, 'The subject, the cake, receives the action. In the active version, “Ava ate the cake,” Ava performs it.'],
      ['In “Mira ran quickly,” the word “quickly” modifies the verb.', true, 'Quickly is an adverb here. It tells us how Mira ran.'],
      ['Every English plural is formed by adding the letter s.', false, 'Some plurals change form. For example, mouse becomes mice and child becomes children.']
    ]
  },
  {
    name: 'Science', icon: 'science', color: 'lilac', topic: 'Physics, biology & chemistry',
    claims: [
      ['Sound needs a material medium to travel.', true, 'Sound propagates through vibrations in matter. With no particles to carry the vibration, ordinary sound cannot cross a vacuum.'],
      ['Earth’s seasons are mainly caused by changes in its distance from the Sun.', false, 'Earth’s tilted axis changes both the angle of sunlight and the length of the day in each hemisphere.'],
      ['Water can evaporate below its boiling point.', true, 'Some molecules at the surface have enough energy to escape. That is how a puddle dries on a cool day.'],
      ['Plants only use oxygen at night.', false, 'Plant cells use oxygen in aerobic respiration during the day as well. Photosynthesis can mask that oxygen uptake in daylight.'],
      ['An atom’s proton count determines its chemical element.', true, 'The number of protons is the atomic number. All carbon atoms have six protons.'],
      ['The Moon produces the visible sunlight that makes it shine at night.', false, 'The bright portion we see is sunlight reflected from the lunar surface.'],
      ['In a vacuum near Earth, two small objects dropped together fall with the same acceleration.', true, 'With air resistance removed, gravitational acceleration at the same location is independent of the falling object’s mass.'],
      ['A material must get hotter while it is melting at a fixed pressure.', false, 'A pure substance can stay at its melting temperature while incoming energy changes it from solid to liquid.']
    ]
  },
  {
    name: 'Geography', icon: 'geo', color: 'blue', topic: 'Maps, oceans & landforms',
    claims: [
      ['The equator is at zero degrees latitude.', true, 'Latitude measures angular distance north or south from the equator. The equator is the reference line.'],
      ['All deserts are hot.', false, 'Deserts are defined by low precipitation. Antarctica contains an extensive cold desert.'],
      ['Africa has land in both the Northern and Southern Hemispheres.', true, 'The equator crosses Africa, leaving part of the continent on each side.'],
      ['Lines of latitude meet at both poles.', false, 'Lines of latitude are parallel circles. Meridians, the lines of longitude, converge at the poles.'],
      ['A map scale of 1:50,000 means that 1 cm on the map represents 500 m on the ground.', true, 'Multiply by 50,000 to get 50,000 cm, then divide by 100 to convert to 500 m.'],
      ['A river must flow south because south is down on many maps.', false, 'Rivers flow downhill under gravity. That downhill path can lead in any compass direction.'],
      ['The Andes run along the western side of South America.', true, 'The mountain chain follows the continent’s western margin near the Pacific Ocean.'],
      ['A peninsula is surrounded by water on every side.', false, 'A peninsula remains connected to a larger landmass. An island is surrounded by water on all sides.']
    ]
  }
];

export const LESSONS = [
  {id:'create',icon:'✦',color:'purple',group:'PowerPoint Basics',title:'Your very first presentation',description:'Turn an idea into a slide show.',minutes:3,tab:'home',challenge:'Name your presentation. Add a title and one more slide.',steps:[
    ['#pres-title','Give your idea a name','A presentation is a set of slides that tells a story. Type a name here, such as “My favourite animal”.'],
    ['#slide-workspace','Meet your slide','This is your page! Click a text box to select it. Click inside again to type your own words.'],
    ['[data-tool="new-slide"]','Add the next part','Choose New Slide, then a layout. A layout is a ready-made place for your title, words, or pictures.'],
    ['.slide-panel','Keep your story in order','Your slides live here. Click one to open it, or drag it to change the order.'],
    ['.present-btn','Share your story','Choose Present to show your slides. It opens in a new tab. Use the arrow keys to move and Esc to finish. Your editor stays in its original tab. Now try it yourself!'],
  ]},
  {id:'themes',icon:'◐',color:'peach',group:'PowerPoint Basics',title:'Colour, themes & text',description:'Give your words a colourful home.',minutes:3,tab:'design',challenge:'Choose a theme, then add a short title in your own words.',steps:[
    ['.design-theme-row','Find a look you love','A theme gives your slide matching colours and a background. Choose one of these little previews.'],
    ['[data-tool="background"]','Make it your colour','You can also pick a background colour. Make sure your words are easy to read against it.'],
    ['[data-tool="text-box"]','Add your words','Open Insert and choose Text Box. A text box is a space where you can write.', 'insert'],
    ['#slide-workspace','Keep it short and clear','Try one big title and a few short sentences. Your audience needs time to read them.'],
  ]},
  {id:'media',icon:'▧',color:'mint',group:'PowerPoint Basics',title:'Pictures, media & SmartArt',description:'Show your idea with more than words.',minutes:4,tab:'insert',challenge:'Add a picture. Then use SmartArt to show three steps, such as “Plant, Water, Grow”.',steps:[
    ['[data-tool="picture"]','A picture tells a story','Choose Picture and pick an image from your device. Use a picture that helps explain your topic.'],
    ['[data-tool="smartart"]','Meet SmartArt','SmartArt turns a few words into a diagram. Choose a process for steps, or a cycle for things that repeat.'],
    ['[data-tool="media"]','Add sound or a video','These buttons let you add audio or video from your device. These play in Studio, but are left out of PowerPoint exports.'],
    ['#slide-workspace','Make room for everything','Drag objects to move them. Select one and pull a corner handle to resize it. Keep your words uncovered.'],
  ]},
  {id:'effects',icon:'✧',color:'yellow',group:'PowerPoint Basics',title:'Make your slides move',description:'Explore animations and transitions.',minutes:4,tab:'animations',challenge:'Give a text box a Fade animation and the slide a Push transition. Present to see the difference.',steps:[
    ['#slide-workspace','One object, one animation','An animation moves or reveals an object. A text box is selected for this guide. You can select a different object after the guide.'],
    ['[data-tool="animation-picker"]','Choose an entrance','Try Fade or Zoom. The effect plays when the slide opens in Present mode.'],
    ['[data-tool="transition-picker"]','Now move between slides','A transition changes the whole slide. Try Push or Wipe, then add another slide to see it in action.', 'transitions'],
    ['.present-btn','Watch your ideas move','Choose Present to try your effects. Use just a few so your audience can focus. Effects stay in Studio and do not export to PowerPoint.'],
  ]},
  {id:'views',icon:'▦',color:'blue',group:'PowerPoint Basics',title:'See your slides in new ways',description:'Pick the right view for the job.',minutes:3,tab:'view',challenge:'Open Slide Sorter to see your whole story. Visit Notes Page and write a reminder for yourself.',steps:[
    ['[data-tool="normal-view"]','Normal view: make things','Use Normal View when you want to write, move objects, or design a slide.'],
    ['[data-tool="slide-sorter-view"]','Slide Sorter: see the story','See all your slides together. Click a slide to open it.'],
    ['[data-tool="outline-view"]','Outline: focus on words','Read and edit your slide text without the pictures getting in the way.'],
    ['[data-tool="notes-page-view"]','Notes: help your future self','Write what you want to say out loud. Your notes are separate from the words on your slide.'],
    ['[data-tool="reading-view"]','Reading: have a look','Reading View lets you look through your slides inside the editor. Choose Normal View when you are ready to edit again.'],
  ]},
  {id:'templates',icon:'▤',color:'blue',group:'Presentation Software',title:'Start with a design template',description:'A little head start for a big idea.',minutes:3,tab:'design',challenge:'Go Home and try the “Animal adventure” or “Space explorer” starter. Replace the example title with your own.',steps:[
    ['.home-link','A ready-made beginning','Home has starter templates for animal, space, and all-about-me presentations. Each gives you a starting design and example words.'],
    ['.design-theme-row','Template or theme?','A template starts your whole presentation with example content. A theme changes the look of a slide you already have.'],
    ['#slide-workspace','Make the template yours','Replace example words with your own ideas. You can move, resize, or delete objects too.'],
    ['[data-tool="new-slide"]','Build on your beginning','Add another slide to keep telling your story. Choose a layout that fits what you want to share.', 'home'],
  ]},
  {id:'formatting',icon:'Aa',color:'purple',group:'Presentation Software',title:'Style your words',description:'Fonts, formatting & alignment.',minutes:3,tab:'home',challenge:'Change a title’s font and size. Make the title bold, then try centre alignment.',steps:[
    ['#slide-workspace','Choose your text box','A text box is selected for this guide. Formatting buttons change the selected box.'],
    ['[data-tool="font-tools"]','Find your font','A font is the shape of your letters. Pick a font, choose a readable size, and try a colour.'],
    ['[data-tool="style-tools"]','Make words stand out','Bold makes letters thicker. Italic tilts them. Underline draws a line below them. These buttons style the whole text box.'],
    ['[data-tool="alignment-tools"]','Line it up','Align Left, Center, and Right move words within their text box. Try a centred title and left-aligned body text.'],
  ]},
  {id:'lists',icon:'☷',color:'mint',group:'Presentation Software',title:'Make a helpful list',description:'Organise your ideas, one line at a time.',minutes:3,tab:'insert',challenge:'Add a bullet list of three things you love. Try a numbered list for three instructions.',steps:[
    ['[data-tool="bullet-list"]','Bullets for ideas','A bullet list gives each idea its own line. Choose Bullet List to add a starter list you can edit.'],
    ['[data-tool="numbered-list"]','Numbers for steps','Use a numbered list when order matters, such as steps in a recipe or an experiment.'],
    ['#slide-workspace','One idea per line','Click inside your list and replace the example words. Keep each item short.'],
    ['[data-tool="text-box"]','Choose what your audience needs','Use a list for key points and a text box for a short explanation. You do not need to fill the whole slide.'],
  ]},
  {id:'wordart',icon:'W',color:'peach',group:'Presentation Software',title:'WordArt & creative objects',description:'Make a title with a little personality.',minutes:3,tab:'insert',challenge:'Add a WordArt title and a shape. Move them so they do not cover each other.',steps:[
    ['[data-tool="wordart"]','Say hello to WordArt','WordArt is decorative text. Choose WordArt to add a colourful, editable heading.'],
    ['[data-tool="shapes"]','Build with objects','A shape, picture, or text box is an object. Try a circle, triangle, or star to support your idea.'],
    ['#slide-workspace','Arrange your objects','Click an object to select it. Drag to move it and pull a handle to resize it.'],
    ['.present-btn','Let your message shine','Decorations are fun! Keep your title easy to read, then present your creation.'],
  ]},
];

export const STARTERS = [
  {id:'animal',title:'Animal adventure',caption:'Introduce an amazing creature',icon:'🐢',color:'mint',heading:'My amazing animal',subtitle:'Meet a creature with a story to tell',background:'#e9f5e9',ink:'#235944'},
  {id:'space',title:'Space explorer',caption:'Take your class to the stars',icon:'🪐',color:'purple',heading:'Our wonderful solar system',subtitle:'A journey beyond our planet',background:'#eee8fb',ink:'#4d368b'},
  {id:'me',title:'All about me',caption:'Share what makes you, you',icon:'🌈',color:'peach',heading:'Hello, this is me!',subtitle:'My favourite things, dreams, and adventures',background:'#fff0df',ink:'#9a4a20'},
];

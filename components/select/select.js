/* Shapes · Select. A native <select> in a Field gets the Field's whole behaviour: judged only once left or on
   submit, the message and aria-invalid / aria-describedby wired the same way. It is the Field's own function. */
export { createField as createSelect } from "../field/field.js";
